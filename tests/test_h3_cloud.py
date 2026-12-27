"""Contract tests use fake ComfyUI replies and never contact a cloud account."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import uuid


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).parents[1] / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


guard = load("guard", "scripts/h3-gce.py")
worker = load("h3", "video/worker.py")


class CloudTests(unittest.TestCase):
    def test_idle_guard_resets_on_running_queued_and_unreachable(self):
        empty = {"queue_running": [], "queue_pending": []}
        states = iter([empty, {**empty, "queue_pending": [1]}, empty, None, empty,
                       {**empty, "queue_running": [1]}, empty, empty, empty])
        times = iter([0, 200, 400, 500, 800])
        with patch.object(guard.subprocess, "run") as run:
            guard.watch(8188, 5, False, lambda _: next(states), lambda: next(times), lambda _: None)
            run.assert_not_called()
        self.assertFalse(guard.idle({}))
        self.assertFalse(guard.idle({"queue_running": [], "queue_pending": None}))

    def test_armed_guard_rechecks_before_poweroff(self):
        empty = {"queue_running": [], "queue_pending": []}
        busy = {**empty, "queue_running": [1]}
        states = iter([empty, empty, busy, empty, empty, empty])
        ticks = iter([0, 300, 315, 615])
        with patch.object(guard.subprocess, "run") as run:
            guard.watch(8188, 5, True, lambda _: next(states), lambda: next(ticks), lambda _: None)
            run.assert_called_once_with(["/usr/bin/systemctl", "poweroff"], check=True)
            self.assertIsNone(next(states, None))

    def test_queue_position_and_durable_submission(self):
        with tempfile.TemporaryDirectory() as directory:
            uid = str(uuid.uuid4())
            config = {"studioDir": directory}
            graph = {k: {"class_type": k, "inputs": {}} for k in
                     ("MiniMaxH3ImageToVideo", "RandomNoise", "SaveVideo")}
            args = dict(config=config, id=uid, op="submit", frames=39, duration_seconds=1,
                        preset="turbo480", prompt="rain", seed=4, workflow=graph, observe=True)
            with patch.object(worker, "service", return_value=8188), patch.object(worker, "api", return_value={"prompt_id": uid}) as send:
                worker.main(args)
                worker.main(args)
                self.assertEqual(send.call_count, 1)
                self.assertEqual(send.call_args.args[2]["client_id"], uid)
            queue = {"queue_running": [], "queue_pending": [[0, "earlier"], [1, uid]]}
            with patch.object(worker, "listening", return_value=True), patch.object(worker, "api", side_effect=[{}, queue]):
                result = worker.main(dict(config=config, id=uid, op="status"))
                self.assertEqual((result["status"],result["position"]), ("queued",2))

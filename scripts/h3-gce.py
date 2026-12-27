"""Optional idle guard for a dedicated GCE Linux VM. Dry run unless explicitly armed."""
import argparse
import json
import os
import subprocess
import time
from urllib import request

HTTP = request.build_opener(request.ProxyHandler({}))


def fetch(url, metadata=False):
    headers = {"Metadata-Flavor": "Google"} if metadata else {}
    with HTTP.open(request.Request(url, headers=headers), timeout=5) as response:
        if metadata and response.headers.get("Metadata-Flavor") != "Google":
            raise ValueError("Expected GCE instance metadata")
        return response.read(8 * 1024 * 1024)


def idle(queue):
    return all(isinstance(queue.get(key), list) and not queue[key]
               for key in ("queue_running", "queue_pending"))


def watch(port, minutes, armed, read_queue, clock=time.monotonic, sleep=time.sleep):
    since = None
    while True:
        try:
            if idle(read_queue(port)):
                now = clock()
                if since is None:
                    since = now
                if now - since >= minutes * 60:
                    if not idle(read_queue(port)):
                        since = None
                        continue
                    if armed:
                        subprocess.run(["/usr/bin/systemctl", "poweroff"], check=True)
                    else:
                        print("Dry run: idle limit reached. VM still running.")
                    return
            else:
                since = None
        except (OSError, ValueError, AttributeError):
            # An unreachable backend is not proof of inactivity.
            since = None
        sleep(15)


def queue(port):
    return json.loads(fetch(f"http://127.0.0.1:{port}/queue"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8188)
    parser.add_argument("--idle-minutes", type=int, default=5)
    parser.add_argument("--poweroff-dedicated-gce", action="store_true")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535 or args.idle_minutes < 5:
        parser.error("Invalid port or idle period under 5 minutes")
    if args.poweroff_dedicated_gce:
        if os.name != "posix" or os.geteuid() != 0:
            parser.error("Requires the dedicated Linux VM system service")
        marker = fetch("http://metadata.google.internal/computeMetadata/v1/instance/attributes/dsh-h3-idle-stop", True)
        if marker.strip() != b"enabled":
            parser.error("Instance metadata opt-in required")
    watch(args.port, args.idle_minutes, args.poweroff_dedicated_gce, queue)

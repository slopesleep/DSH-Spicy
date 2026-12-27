"""Minimal loopback ComfyUI fixture for h3-loopback.mjs."""
import asyncio, json, sys, pathlib, os
from aiohttp import web
root = pathlib.Path(sys.argv[1])
root.mkdir(exist_ok=True)
os.chdir(root)
app = web.Application()
sockets = {}
jobs = {}
async def ws(req):
    sock = web.WebSocketResponse()
    await sock.prepare(req)
    sockets[req.query['clientId']] = sock
    async for _ in sock: pass
    return sock
async def stats(req):
    return web.json_response({"devices":[{"name":"demo GPU"}]})
async def ref(req):
    data=await req.post()
    assert data['image'].filename.endswith('.png')
    return web.json_response({"name":data["image"].filename,"subfolder":"dsh-h3-ref","type":"input"})
async def submit(req):
    payload = await req.json()
    uid = payload["prompt_id"]
    graph = payload["prompt"]
    assert uid == payload["client_id"]
    sample = next(k for k,node in graph.items() if node["class_type"] == "SamplerCustomAdvanced")
    jobs[uid] = True
    await sockets[uid].send_json({"type":"progress","data":{"prompt_id":uid,"node":sample,"value":3,"max":8}})
    return web.json_response({"prompt_id":uid})
async def queue(req):
    return web.json_response({"queue_running":[[0,k] for k in jobs],"queue_pending":[]})
async def history(req):
    uid=req.match_info["uid"]
    if jobs[uid]:
        jobs[uid]=False
        return web.json_response({})
    path=root / "output" / "dsh-h3-video"
    path.mkdir(exist_ok=True,parents=True)
    filename=uid+"_0001.mp4"
    (path/filename).write_bytes(b"mock-video")
    return web.json_response({uid:{"status":{"status_str":"success","completed":True},"outputs":{"8":{"videos":[{"type":"output","filename":filename,"subfolder":"dsh-h3-video"}]}}}})
app.add_routes([web.post("/upload/image",ref),web.get('/ws',ws),web.get('/system_stats',stats),web.get('/history/{uid}',history),web.post('/prompt',submit),web.get('/queue',queue)])
async def main():
    runner=web.AppRunner(app)
    await runner.setup()
    site=web.TCPSite(runner,"127.0.0.1",0)
    await site.start()
    port=runner.addresses[0][1]
    (root/"connection.json").write_text(json.dumps({"transport":"local","python":sys.executable,"worker":{"studioDir":str(root),"port":port}}))
    print("READY",flush=True)
    await asyncio.to_thread(sys.stdin.buffer.read, 1)
    await runner.cleanup()
asyncio.run(main())

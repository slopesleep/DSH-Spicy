// ComfyUI events are node-local. Never infer an overall completion percentage.
import { openEndpoint } from './references.js';

const stages = {
  MiniMaxH3ImageToVideo:'编码提示词', MiniMaxH3ReferenceToVideo:'编码参考素材',
  CLIPLoader:'加载文本编码器', UNETLoader:'加载视频模型', VAELoader:'加载解码器',
  LoadImage:'读取参考图', SamplerCustomAdvanced:'采样', KSampler:'采样',
  VAEDecode:'解码画面', VAEDecodeAudio:'解码音频', CreateVideo:'合成音视频', SaveVideo:'保存成片',
};

export function readProgress(id, graph, {type,data} = {}) {
  if (!data || data.prompt_id !== id) return;
  if (type === 'execution_start') return {stage:'准备模型'};
  if (type === 'execution_success' || (type === 'executing' && data.node === null))
    return {stage:'等待取回成片'};
  if (!['executing','progress'].includes(type)) return;
  const kind = graph[data.node]?.class_type;
  const stage = stages[kind] || '执行工作流';
  const {value,max} = data;
  if (type === 'progress' && Number.isFinite(value) && Number.isFinite(max) && max > 0 && value >= 0 && value <= max)
    return {stage, value, max};
  return {stage};
}

const watches = new Map();
export const snapshot = id => watches.get(id)?.progress;
export const unwatch = id => watches.get(id)?.close();

export async function observe(target, port, id, graph) {
  if (typeof WebSocket === 'undefined') return false;
  if (watches.has(id)) return true;
  const endpoint = await openEndpoint(target, port);
  if (watches.has(id)) {
    endpoint.close();
    return true;
  }
  // Do not retain prompt or reference values for the life of the socket.
  const classes = Object.fromEntries(Object.entries(graph).map(([key,n]) => [key,{class_type:n.class_type}]));
  let socket, timeout, expiry;
  const watch = {
    close() {
      if (watches.get(id) === watch) watches.delete(id);
      clearTimeout(timeout);
      clearTimeout(expiry);
      socket?.close();
      endpoint.close();
    },
  };
  try {
    socket = new WebSocket('ws://127.0.0.1:' + endpoint.localPort + '/ws?clientId=' + id);
    watches.set(id, watch);
    expiry = setTimeout(watch.close, 2 * 3600000);
    expiry.unref?.();
    socket.onmessage = event => {
      if (typeof event.data !== 'string') return;
      try {
        const message = JSON.parse(event.data);
        const next = readProgress(id,classes,message);
        if (next) watch.progress = next;
        if (message.data?.prompt_id === id && ['execution_success','execution_error','execution_interrupted'].includes(message.type))
          watch.close();
      } catch { /* Unsupported frames cannot invalidate a job. */ }
    };
    return await new Promise(resolve => {
      timeout = setTimeout(() => { resolve(false); watch.close(); }, 7000);
      socket.onopen = () => { clearTimeout(timeout); resolve(true); };
      socket.onerror = socket.onclose = () => { resolve(false); watch.close(); };
    });
  } catch {
    watch.close();
    return false;
  }
}

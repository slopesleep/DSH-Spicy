// Modified by slopesleep for the DSH-Spicy cloud fork. See NOTICE.
import {css} from './style.js';
import {Clapperboard, ImagePlus, Sparkles} from 'lucide-react';
import {createElement as h, useState, useEffect, useRef} from 'react';
const base = '/api/h3-video/';
const pendingKey = 'dsh-h3-video.pending';
const modes = [['turbo480','480p · Turbo'],['turbo768','768p · Turbo'],['quality480','480p · 质量'],['quality768','768p · 质量']];
const labels = {queued:'已排队',running:'生成中',complete:'已完成',failed:'生成失败',unknown:'等待确认'};
const url = id => base+'video?id='+encodeURIComponent(id);
async function api(route, data) {
  const response = await fetch(base+route, data ? {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)} : {cache:'no-store'});
  const value = await response.json();
  if(!response.ok) throw Error(value.error || '请求失败');
  return value;
}
const clipId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const posterUrl=id=>base+'poster?id='+encodeURIComponent(id);
// Electron's custom app scheme can return a poster yet stall on media range
// requests. Read via the authenticated page origin and give Chromium a Blob
// only when playback is requested. Revoke it when the player goes away.
function bindPlayer(video,id){
  const abort=new AbortController();
  let objectUrl='',loading=false,disposed=false,compat=false;
  const local=location.protocol==='dsh-app:';
  function report(text){video.closest('.h3player,.h3inline')?.querySelector('.h3playmsg')?.replaceChildren(text);}
  async function load(){
    if(disposed || loading)return;
    if(objectUrl){await video.play().catch(()=>{});return;}
    loading=true;compat=true;report('正在准备兼容预览…');
    try{
      let res=await fetch(base+'preview?id='+encodeURIComponent(id),{signal:abort.signal});
      if(!res.ok && local)res=await fetch(url(id),{signal:abort.signal});
      if(!res.ok){const err=await res.json().catch(()=>({}));throw Error(err.error || 'HTTP '+res.status);}
      const blob=await res.blob();
      if(disposed)return;
      if(!blob.size)throw Error('文件为空');
      objectUrl=URL.createObjectURL(blob);video.src=objectUrl;
      await video.play();report('');
    }catch(e){if(!disposed)report('播放未开始：'+(video.error?.message || e.message)+'。可重试或下载 MP4。');}
    finally{loading=false;}
  }
  const trigger=()=>{if(local || video.error)load();else video.play().catch(()=>load());};
  const fail=()=>{
    if(disposed)return;
    if(!compat && !local){load();return;}
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl='';}
    report('无法播放预览（'+(video.error?.message || video.error?.code || '媒体错误')+'）');
  };
  const playing=()=>report('');
  let lastSecond=-1;
  function updateTime(){
    const second=Math.floor(video.currentTime);
    if(second===lastSecond || !Number.isFinite(video.duration))return;
    lastSecond=second;
    const format=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
    video.closest('.h3player,.h3inline')?.querySelector('.h3time')?.replaceChildren(format(second)+' / '+format(video.duration));
  }
  video.addEventListener('timeupdate',updateTime);
  video.addEventListener('error',fail);video.addEventListener('playing',playing);
  if(!local)video.src=url(id);
  return {trigger,dispose(){
    disposed=true;abort.abort();video.removeEventListener('timeupdate',updateTime);video.removeEventListener('error',fail);video.removeEventListener('playing',playing);
    video.pause();video.removeAttribute('src');video.load();if(objectUrl)URL.revokeObjectURL(objectUrl);
  }};
}
function Player({id,title,autoStart=false}){
  const node=useRef(null),control=useRef(null);
  const [started,setStarted]=useState(autoStart);
  useEffect(()=>{
    const bound=bindPlayer(node.current,id);control.current=bound;if(autoStart)bound.trigger();
    return ()=>{bound.dispose();control.current=null;};
  },[id]);
  return h('div',{className:'h3player'},h('div',{className:'h3frame'},
    h('video',{ref:node,controls:started,playsInline:true,preload:'metadata',poster:posterUrl(id),'aria-label':title}),
    !started && h('button',{className:'h3playbtn','aria-label':'播放 '+title,onClick:()=>{setStarted(true);control.current?.trigger();}},'▶')),
    h('div',{className:'h3foot'},h('span',{className:'h3playmsg',role:'status'}),h('small',{className:'h3time'}),started && h('button',{onClick:()=>control.current?.trigger()},'重新播放'),h('a',{href:url(id),download:'H3-'+id+'.mp4'},'下载 MP4')));
}
// Adapted from dsh-comfyui's MIT inline-media observer. Only our playback
// links and known H3 cache links resolve to this fixed same-origin route.
function installChatPlayers(){
  if(typeof document==='undefined')return;
  const mounted=new Map();
  function idFor(link){
    if(link.closest('.h3page,.h3inline,.h3tool') || link.hasAttribute('download'))return;
    let u;try{u=new URL(link.getAttribute('href'),location.href);}catch{return;}
    if(u.host===location.host && u.protocol===location.protocol && u.pathname===base+'video'){
      const id=u.searchParams.get('id');if(clipId.test(id))return id;
    }
    if(!['file:',location.protocol].includes(u.protocol) || (u.host && u.host!==location.host))return;
    const match=u.pathname.match(/\/attachments\/videos\/h3\/([a-f0-9-]+)\.mp4$/);
    if(match && clipId.test(match[1]))return match[1];
  }
  function scan(){
    for(const [link,entry] of mounted){
      if(link.isConnected && entry.wrap.isConnected && idFor(link)===entry.id)continue;
      entry.dispose();entry.wrap.remove();mounted.delete(link);
    }
    for(const link of document.querySelectorAll('a[href*="/h3-video/video"],a[href*="/videos/h3/"]')){
      const id=idFor(link);if(!id || link.hasAttribute('download') || mounted.has(link))continue;
      const wrap=document.createElement('span');wrap.className='h3inline';
      const video=document.createElement('video');video.playsInline=true;video.preload='none';video.poster=posterUrl(id);
      const button=document.createElement('button');button.textContent='▶ 播放视频';button.type='button';
      const message=document.createElement('span');message.className='h3playmsg';message.setAttribute('role','status');
      const time=document.createElement('small');time.className='h3time';wrap.append(video,button,message,time);link.after(wrap);
      const player=bindPlayer(video,id);button.onclick=()=>{video.controls=true;player.trigger();};
      mounted.set(link,{id,wrap,dispose:player.dispose});
    }
  }
  let frame=0;
  const observer=new MutationObserver(()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;scan();});});
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});scan();
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);for(const v of mounted.values()){v.dispose();v.wrap.remove();}};
}

async function importBlob(blob,title,signal){
  const response=await fetch(base+'import',{method:'POST',headers:{'content-type':'video/mp4'},body:blob,signal});
  const value=await response.json();if(!response.ok)throw Error(value.error || '导入失败');
  return value.id;
}
function DeliveredVideo({sessionId,file,readBytes}){
  const [id,setId]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const controller=useRef(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  const title=file.path.split(/[\\/]/).pop();
  async function openDelivered(){
    if(busy)return;
    setBusy(true);setError('');
    const abort=new AbortController();controller.current=abort;
    try{
      const chunks=[];let offset=0,version;
      for(;;){
        const result=await readBytes(sessionId,file.path,{range:{offset,length:1024*1024}},abort.signal);
        if(!result.ok)throw Error(result.error?.message || '原文件不可读');
        const row=result.value;
        if((version!==undefined && version!==row.version) || row.offset!==offset)throw Error('读取期间文件发生变化');
        version=row.version;
        if(row.bytes>256*1024*1024 || offset+row.data.byteLength>256*1024*1024)throw Error('该视频超过 256 MiB，请使用本机播放器打开');
        chunks.push(row.data);offset+=row.data.byteLength;
        if(row.eof)break;
        if(!row.data.byteLength)throw Error('原文件读取中断');
      }
      const key=await importBlob(new Blob(chunks,{type:'video/mp4'}),title,abort.signal);
      if(!abort.signal.aborted)setId(key);
    }catch(e){if(!abort.signal.aborted)setError(e.message);}finally{if(!abort.signal.aborted)setBusy(false);}
  }
  return h('div',{className:'h3tool'},id?h(Player,{id,title,autoStart:true}):
    h('button',{disabled:busy,onClick:openDelivered},busy?'读取视频…':'▶ 在对话中播放 '+title),
    error&&h('small',{role:'alert'},error));
}

function Progress({id, sending, message, job}) {
  const [live,setLive]=useState({});
  const [elapsed,setElapsed]=useState(0);
  useEffect(()=>{
    const since=Number(localStorage.getItem(pendingKey+'.since')) || Date.now();
    const tick=()=>setElapsed(Math.max(0,Math.floor((Date.now()-since)/1000)));
    tick();
    const timer=setInterval(tick,1000);
    return ()=>clearInterval(timer);
  },[id]);
  useEffect(()=>{
    if(sending || job?.status!=='running'){setLive({});return;}
    let stopped=false,timer;
    async function update(){
      try{
        const value=await api('progress',{id});
        if(!stopped)setLive(value);
      }catch{if(!stopped)setLive({});}
      if(!stopped)timer=setTimeout(update,1200);
    }
    update();
    return ()=>{stopped=true;clearTimeout(timer);};
  },[id,sending,job?.status]);
  const step=job?.status==='running' ? (live.stage?live:job.progress) : undefined;
  const label=step?.stage || (job?.status==='queued' && job.position?'排队中 · 第 '+job.position+' 位':message);
  return h('div',{className:'h3progress'},
    h('div',{className:'h3row'},h('strong',{role:'status'},label || '准备任务'),
      h('small',null,Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0'))),
    h('progress',{'aria-label':step?.stage || '视频生成',max:step?.max || 1,value:step?.max?step.value:undefined}),
    step?.max && h('small',null,'当前节点 · '+step.value+' / '+step.max+' · '+Math.floor(step.value/step.max*100)+'%'),
    h('small',null,'任务 ID · '+id));
}

function Device({pending,release}){
  const [transport,setTransport]=useState('');
  const [state,setState]=useState('');
  const [note,setNote]=useState('');
  useEffect(()=>{
    let disposed=false;
    api('target').then(v=>{if(!disposed)setTransport(v.transport);})
      .catch(e=>{if(!disposed){setState('error');setNote(e.message);}});
    return ()=>{disposed=true;};
  },[]);
  async function probe(){
    setState('checking');setNote('');
    try{
      const result=await api('probe',{});
      setState('online');setNote(result.device || '已连接');
    }catch(e){setState('error');setNote(e.message);}
  }
  return h('div',null,
    h('header',{className:'h3head'},h('h1',null,'MiniMax H3'),
      h('div',{className:'h3device'},
        h('span',{className:'h3dot','data-state':state}),
        ({local:'本机',ssh:'Windows · SSH','ssh-linux':'Linux · SSH'})[transport] || '待配置',
        h('button',{onClick:probe,disabled:state==='checking'},state==='checking'?'检测中…':'检测连接'),
        transport!=='ssh-linux' && h('button',{onClick:release,disabled:!!pending},'释放显卡'))),
    note && h('p',{className:'h3msg',role:state==='error'?'alert':'status'},note),
    transport==='ssh-linux' && h('p',{className:'h3notice'},'提示词与所选素材将发送至远端。关闭页面不会停止云服务器。'));
}

export function VideoPage() {
  const [prompt,setPrompt]=useState(''),[preset,setPreset]=useState('turbo480'),[seed,setSeed]=useState('');
  const [duration,setDuration]=useState('5');
  const [invalidRefs,setInvalidRefs]=useState(false),[refs,setRefs]=useState([]),[uploading,setUploading]=useState(false);
  const [aspect,setAspect]=useState(''),[steps,setSteps]=useState('');
  const quality=preset.startsWith('quality');
  const validSteps=!quality || steps==='' || (Number.isInteger(Number(steps)) && Number(steps)>=4 && Number(steps)<=50);
  const seconds=Number(duration);
  const validDuration=Number.isFinite(seconds) && seconds>=1 && seconds<=15;
  const [pending,setPending]=useState(()=>localStorage.getItem(pendingKey)||'');
  const [sending,setSending]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const [job,setJob]=useState(null);
  const [selected,setSelected]=useState(()=>localStorage.getItem('h3.last-preview') || '');
  const submitLock=useRef(false);
  useEffect(()=>{
    if(!pending || sending) return;
    let stopped=false, timer;
    async function poll(){
      try{
        const job=await api('status',{id:pending});
        if(stopped)return;
        const timing=job.frames ? ' · '+job.frames+' 帧 · '+Number(job.actual_seconds).toFixed(2)+' 秒' : '';
        setJob(job); setError(job.status==='unknown'?job.message || '暂时无法确认任务，请核对服务日志。':''); setMessage((labels[job.status] || job.status)+timing);
        if(job.status==='complete' || job.status==='failed'){
          localStorage.removeItem(pendingKey); setPending('');
          if(job.status==='failed')setError(job.message || '生成失败');
          else{localStorage.setItem('h3.last-preview',pending);setSelected(pending);}
          return;
        }
      }catch(e){if(!stopped){setJob(null);setMessage('等待重新连接');setError(e.message);}}
      if(!stopped)timer=setTimeout(poll,4500);
    }
    poll();return ()=>{stopped=true;clearTimeout(timer);};
  },[pending,sending]);
  async function loadRefs(files){
    setInvalidRefs(false);
    if(!files.length){setRefs([]);return;}
    setUploading(true);setError('');
    try{
      if(files.length>9)throw Error('每镜最多 9 张参考图');
      const items=[];
      for(const file of files){
        if(file.size>16*1024*1024)throw Error('图片超过 16 MiB');
        const res=await fetch(base+'reference',{method:'POST',headers:{'content-type':file.type},body:file});
        const value=await res.json();
        if(!res.ok)throw Error(value.error);
        if(items.some(item=>item.id===value.id))throw Error('同一张参考图只能选择一次');
        items.push({name:file.name,id:value.id});
      }
      setRefs(items);setPreset(old=>old.replace('turbo','quality'));
    }catch(e){setInvalidRefs(true);setRefs([]);setError(e.message);}finally{setUploading(false);}
  }
  async function generate(){
    if(uploading || invalidRefs || submitLock.current || pending || !prompt.trim() || !validDuration || !validSteps)return;
    if(seed!=='' && (!Number.isInteger(Number(seed)) || Number(seed)<0 || Number(seed)>2147483647)){setError('种子范围为 0–2147483647');return;}
    submitLock.current=true;setJob(null);
    localStorage.setItem(pendingKey+'.since',String(Date.now()));
    setSending(true);setError('');setMessage('正在连接 H3…');
    const id=crypto.randomUUID();localStorage.setItem(pendingKey,id);setPending(id);
    try{await api('generate',{id,prompt,preset,reference_images:refs.map(r=>r.id),duration_seconds:seconds,...(aspect?{aspect}:{}),...(quality && steps!==''?{steps:Number(steps)}:{}),...(seed!==''?{seed:Number(seed)}:{})});setMessage('已提交');}
    catch(e){setError(e.message);setMessage('可按任务 ID 查询提交结果');}
    finally{submitLock.current=false;setSending(false);}
  }
  async function release(){setError('');try{const r=await api('release',{});setMessage(({released:'显卡已释放，可切回 Qwen 生图。',busy:'队列或视频调度器仍在使用显卡。',shared:'当前没有由本插件启动的工作台。'})[r.status] || r.message);}catch(e){setError(e.message);}}
  return h('main',{className:'h3page'},h('div',{className:'h3wrap'},
    h(Device,{pending,release}),
    h('div',{className:'h3grid'},
      h('section',{className:'h3monitor'},
        h('div',{className:'h3row'},h('h2',null, pending && selected?'上次成片':'成片预览'),
          selected?h('button',{onClick:()=>{localStorage.removeItem('h3.last-preview');setSelected('');}},'清除预览'):h('small',null,'MP4 · 24 fps')),
        clipId.test(selected)?h(Player,{key:selected,id:selected,title:'成片预览'}):
          h('div',{className:'h3screen'},h('div',null,h(Clapperboard,{size:34,strokeWidth:1.5}),
            h('span',null,pending?'任务进行中':'完成后在这里预览'),
            !pending && h('small',null,'从描述开始，或添加参考图'))),
        pending?h(Progress,{key:pending,id:pending,sending,message,job}):
          message && h('div',{className:'h3msg',role:'status'},message),
        error && h('div',{className:'h3msg',role:'alert'},error),
        pending && !sending && error && h('button',{onClick:()=>{
          localStorage.removeItem(pendingKey);setPending('');setError('');
          setMessage('已停止跟踪，未取消远端任务。可在对话中查询 '+pending);
        }},'停止跟踪此任务')),
      h('section',{className:'h3form'},
      h('label',null,h('span',{className:'h3row'},'画面与声音',h('small',null,prompt.length+' / 12000')),h('textarea',{value:prompt,maxLength:12000,onChange:e=>setPrompt(e.target.value),placeholder:'描述主体、动作、镜头和环境声…'})),
      h('label',{className:'h3pick'},h(ImagePlus,{size:20}),'添加参考图',h('small',null,'最多 9 张 · 每张 16 MiB 以内'),h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',multiple:true,disabled:uploading||sending,onChange:e=>loadRefs(Array.from(e.target.files))})),
      (invalidRefs || refs.length>0) && h('button',{onClick:e=>{e.currentTarget.parentElement.querySelector('input[type=file]').value='';setRefs([]);setInvalidRefs(false);setError('');},disabled:uploading},'清空参考图'),
      uploading && h('small',null,'正在导入参考图…'),
      refs.length>0 && h('small',null,refs.map((r,i)=>'<Picture '+(i+1)+'> '+r.name).join(' · ')),
      h('div',{className:'h3fields'},h('label',null,'生成档位',h('select',{value:preset,onChange:e=>setPreset(e.target.value)},modes.filter(([id])=>!refs.length||id.startsWith('quality')).map(([id,label])=>h('option',{key:id,value:id},label)))),
      h('label',null,'单镜时长（秒）',h('input',{type:'number',min:1,max:15,step:'any',value:duration,onChange:e=>setDuration(e.target.value),'aria-invalid':!validDuration}))),
      h('details',{className:'h3advanced'},h('summary',null,'高级设置'),
        h('label',null,'画幅',h('select',{value:aspect,onChange:e=>setAspect(e.target.value)},
          [['','跟随工作流'],['landscape','横屏'],['portrait','竖屏'],['square','方形']].map(([id,title])=>h('option',{key:id,value:id},title)))),
        h('label',null,'采样步数',h('input',{type:'number',min:4,max:50,step:1,disabled:!quality,value:quality?steps:'8',placeholder:'工作流默认（内置 20 步）',onChange:e=>setSteps(e.target.value),'aria-invalid':!validSteps})),
        h('small',null,quality?'4–50 步。步数越高通常越慢，可固定种子比较效果。':'内置 Turbo 使用 8 步蒸馏采样。选择质量档可调整步数。'),
        h('label',null,'随机种子',h('input',{type:'number',min:0,max:2147483647,value:seed,onChange:e=>setSeed(e.target.value),placeholder:'自动'})),h('small',null,'留空自动抽取；填写 0–2147483647 可复用同一随机输入。')),
      h('small',null,validDuration?'预计 '+(5+17*Math.ceil((seconds*24-5)/17))+' 帧 · 时长按 H3 规格向上对齐':'请输入 1–15 秒'),h('button',{className:'h3go',onClick:generate,disabled:uploading||invalidRefs||!validDuration||!validSteps||!prompt.trim()||!!pending||sending},h(Sparkles,{size:16}),pending?'正在处理…':'生成视频')))));
}
export function installVideoPlayers(ctx) {
  ctx.effect(()=>installChatPlayers(),'H3 chat players');
  ctx.effect(()=>{const style=document.createElement('style');style.textContent=css;document.head.append(style);return ()=>style.remove();},'H3 player styles');
  ctx.inject(['remote','remote.workspaceFiles'],owner=>{
    owner.slots.inject('conversation.chat.turnTail',()=>owner.slots.register({name:'conversation.chat.turnTail',id:'h3-delivered-videos',inject:()=>({})},({turn,sessionId})=>{
      const files=turn?.data?.get('deliverables')?.presented || [];
      return [...new Set(files.map(f=>f.path).filter(p=>typeof p==='string' && /\.mp4$/i.test(p)))].map(path=>
        h(DeliveredVideo,{key:sessionId+'-'+path,sessionId,file:{path},readBytes:(...args)=>owner.remote.workspaceFiles.readBytes(...args)}));
    }));
  });
  for(const name of ['h3_generate_video','h3_video_status']){
    ctx.slots.inject('tool.call.toolview',()=>ctx.slots.register({name:'tool.call.toolview',key:name},({block})=>{
      const meta=block?.meta;
      if(meta?.status==='complete' && clipId.test(meta.id))return h('div',{className:'h3tool'},h(Player,{key:meta.id,id:meta.id,title:'H3 成片'}));
      return h('span',null,meta?.message || labels[meta?.status] || (block?.isError?'视频任务失败':block?.kind==='tool-result'?'H3 视频结果':'正在处理 H3 视频…'));
    }));
  }
}

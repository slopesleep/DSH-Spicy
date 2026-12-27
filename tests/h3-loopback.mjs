// Isolated loopback smoke test. No GPU, DSH profile or external host is used.
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {readFile,mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import assert from 'node:assert/strict';
if (process.platform !== 'win32') throw Error('This smoke test uses the Windows local transport');
const home = await mkdtemp(resolve(tmpdir(),'h3-smoke-'));
process.env.DSH_HOME=home;
process.env.DSH_H3_CONFIG=resolve(home,'connection.json');
const p=spawn(process.env.QWEN_TEST_PYTHON || 'python',[fileURLToPath(new URL('./h3_mock.py', import.meta.url)),home],{stdio:['pipe','pipe','inherit']});
try {
 await Promise.race([once(p.stdout,'data'), once(p,'exit').then(()=>{throw Error('Mock ComfyUI exited before startup');})]);
 const {apply}=await import('../video/index.js');
 let routes={};
 const ctx={tools:{register(){}},inject:(_,f)=>f(ctx),effect:f=>f(),webServer:{register:({path,handler})=>{routes[path.split('/').pop()]=handler}}};
 apply(ctx);
 async function call(route,body={}){
   let result;
   const req={method:'POST',headers:{'content-type':'application/json'},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(body))}};
   await routes[route](req,{writeHead(){},end(data){result=JSON.parse(data)}});
   if(result.error)throw Error(result.error);
   console.log(route,result.status||result.stage||result.device);
   return result;
 }
 const data=Buffer.from('89504e470d0a1a0a','hex');
 const hash=createHash('sha256').update(data).digest('hex');
 const folder=resolve(process.env.DSH_HOME,'attachments/v1/objects',hash.slice(0,2));
 await mkdir(folder,{recursive:true});
 await writeFile(resolve(folder,hash),data);
 for(const reference_images of [[],['sha256:'+hash]]){
 const id=crypto.randomUUID();
 await call('probe');
 await call('generate',{id,prompt:'sunrise',reference_images});
 const st=await call('status',{id});
 assert.equal(st.status,'running');
 assert.deepEqual(await call('progress',{id}),{stage:'采样',value:3,max:8});
 const done=await call('status',{id});
 assert.equal(done.status,'complete');
 assert.equal(await readFile(done.path,'utf8'),'mock-video');
 console.log('mock MP4 verified',done.mode);}
} finally {
 if (p.exitCode === null && p.signalCode === null) {
   const done=once(p,'exit');
   p.stdin.end();
   await done;
 }
 await rm(home,{recursive:true,force:true,maxRetries:5});
}

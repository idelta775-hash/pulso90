'use strict';
const {createArenaServer}=require('./server.cjs');
const {spawn}=require('node:child_process'),{mkdtempSync,readFileSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const assert=require('node:assert/strict');
const browser=process.env.BROWSER_PATH;if(!browser)throw Error('Set BROWSER_PATH to headless-shell');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=15000){
 const deadline=Date.now()+ms;let last;
 while(Date.now()<deadline){try{const v=await fn();if(v)return v;}catch(e){last=e;}await delay(100);}
 throw Error('Timeout: '+label+(last?' ('+last.message+')':''));
}
async function main(){
 const persistent=process.env.ARENA_SMOKE_PERSIST==='1',root=mkdtempSync(join(tmpdir(),'pulso-arena-')),profile=join(root,'browser');
 let server,repository;
 async function start(port=0){
  repository=persistent?new (require('./persistence.cjs').SqliteCheckpoint)(join(root,'arena.sqlite')):null;
  const store=new (require('./match-store.cjs').MatchStore)({repository});server=createArenaServer({store});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});return server.address().port;
 }
 async function stop(){if(server){const closing=server;server=null;closing.closeAllConnections();await new Promise(resolve=>closing.close(resolve));}if(repository){repository.close();repository=null;}}
 const port=await start(),base='http://127.0.0.1:'+port;
 let child,ws,stderr='',sequence=0;const requests=new Map(),exceptions=[];
 try{
  child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','about:blank'],{windowsHide:true});
  child.stderr.on('data',data=>stderr+=data);child.on('error',e=>{stderr+=e.message;});
  const endpoint=await until(async()=>{
   try{const [port]=readFileSync(join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/u);const v=await fetch('http://127.0.0.1:'+port+'/json/version');return (await v.json()).webSocketDebuggerUrl;}catch(e){return /DevTools listening on (ws:\/\/127\.0\.0\.1:[^\s]+)/.exec(stderr)?.[1];}
  },'browser endpoint');
  ws=new WebSocket(endpoint);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  ws.addEventListener('message',ev=>{
   const data=JSON.parse(ev.data);
   if(data.id&&requests.has(data.id)){const r=requests.get(data.id);requests.delete(data.id);clearTimeout(r.timer);data.error?r.reject(Error(data.error.message)):r.resolve(data.result);}
   if(data.method==='Runtime.exceptionThrown')exceptions.push(data.params.exceptionDetails.text);
  });
  function call(method,params={},sessionId){
   return new Promise((resolve,reject)=>{const id=++sequence;const timer=setTimeout(()=>{requests.delete(id);reject(Error('CDP timeout '+method));},7000);requests.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});
  }
  async function page(width){
   const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
   await call('Runtime.enable',{},sessionId);await call('Page.enable',{},sessionId);
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false},sessionId);
   await call('Page.navigate',{url:base+'/'},sessionId);
   await until(async()=>await evaluate(sessionId,'document.readyState==="complete" && !!document.getElementById("create")'),'document');
   return sessionId;
  }
  async function evaluate(sessionId,expression){
   const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId);
   if(result.exceptionDetails)throw Error('JS evaluation error');return result.result.value;
  }
  const a=await page(1000),b=await page(390);
  const $=id=>'document.getElementById('+JSON.stringify(id)+')',sq=i=>'document.querySelector("[data-square=\\\"'+i+'\\\"]")';
  for(const [p,w] of [[a,1000],[b,390]])assert.equal(await evaluate(p,'innerWidth==='+w+'&&document.documentElement.scrollWidth<=innerWidth'),true);
  await evaluate(a,$('create')+'.requestSubmit()');
  await until(()=>evaluate(a,'!'+$('invitation')+'.hidden && '+$('invite')+'.value.length===16'),'invite');
  const invite=await evaluate(a,$('invite')+'.value');
  await evaluate(b,$('joinCode')+'.value='+JSON.stringify(invite)+';'+$('join')+'.requestSubmit()');
  await until(()=>evaluate(a,$('status')+'.textContent.startsWith("Sua vez")'),'host ready');
  await until(()=>evaluate(b,$('status')+'.textContent==="Vez do adversário."'),'guest ready');
  assert(await evaluate(b,sq(17)+'.disabled'));
  await evaluate(a,sq(40)+'.click()');assert(await evaluate(a,sq(33)+'.classList.contains("target")'));
  await evaluate(a,sq(33)+'.click()');
  await until(()=>evaluate(a,$('ply')+'.textContent==="Jogadas: 1"'),'host move');
  await until(()=>evaluate(b,$('ply')+'.textContent==="Jogadas: 1" && '+$('status')+'.textContent.startsWith("Sua vez")'),'guest synced');
  await evaluate(b,sq(17)+'.click();'+sq(24)+'.click()');
  await until(()=>evaluate(a,$('ply')+'.textContent==="Jogadas: 2" && '+$('status')+'.textContent.startsWith("Sua vez")'),'host synced');
  await until(()=>evaluate(b,$('ply')+'.textContent==="Jogadas: 2"'),'guest second move');
  await call('Page.reload',{},b);
  await until(()=>evaluate(b,$('ply')+'.textContent==="Jogadas: 2" && '+$('seat')+'.textContent.includes("escuras")'),'guest restoration');
  for(const p of [a,b])assert(await evaluate(p,sq(33)+'.querySelector(".piece.white")!==null && '+sq(24)+'.querySelector(".piece.black")!==null && document.documentElement.scrollWidth<=innerWidth'));
  if(persistent){
   await stop();
   await until(()=>evaluate(a,$('notice')+'.textContent.includes("indisponível")'),'browser observes disconnection');
   await start(port);
   await until(()=>evaluate(a,$('ply')+'.textContent==="Jogadas: 2" && '+$('status')+'.textContent.startsWith("Sua vez")'),'host after restart');
   await until(()=>evaluate(b,$('ply')+'.textContent==="Jogadas: 2" && '+$('status')+'.textContent.includes("advers")'),'guest after restart');
   await evaluate(a,'document.querySelector(".sq.pick").click();document.querySelector(".sq.target").click()');
   await until(()=>evaluate(a,$('ply')+'.textContent==="Jogadas: 3"'),'host new move after restart');
   await until(()=>evaluate(b,$('ply')+'.textContent==="Jogadas: 3"'),'guest new move after restart');
   console.log('Persistent browser restart passed: same port, same tabs, same seats, next move synced.');
  }
  assert.deepEqual(exceptions,[]);
  console.log('Browser smoke: two independent tabs, 1000px and 390px, create/join, both turns, shared board, reload restoration, no uncaught exceptions.');
 }finally{
  if(ws){ws.close();}if(child){child.kill();await delay(300);}
  for(const r of requests.values()){clearTimeout(r.timer);r.reject(Error('Browser closed'));}
  await stop();try{rmSync(root,{recursive:true,force:true});}catch{}
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});

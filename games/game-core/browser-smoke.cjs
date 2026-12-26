'use strict';
const {createStudioDemoServer}=require('./demo-server.cjs');
const {spawn}=require('node:child_process'),{mkdtempSync,readFileSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const assert=require('node:assert/strict');
const browser=process.env.BROWSER_PATH;if(!browser)throw Error('Set BROWSER_PATH to headless-shell');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=15000){const end=Date.now()+ms;let last;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch(e){last=e;}await delay(100);}throw Error('Timeout: '+label+(last?' '+last.message:''));}
async function main(){
 const server=createStudioDemoServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port,profile=mkdtempSync(join(tmpdir(),'pulso-chess-'));
 let child,ws,stderr='',sequence=0;const requests=new Map(),exceptions=[];
 try{
  child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','about:blank'],{windowsHide:true});
  child.stderr.on('data',data=>stderr+=data);child.on('error',e=>stderr+=e.message);
  const endpoint=await until(async()=>{try{const [port]=readFileSync(join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/u);return (await(await fetch('http://127.0.0.1:'+port+'/json/version')).json()).webSocketDebuggerUrl;}catch(e){return /DevTools listening on (ws:\/\/127\.0\.0\.1:[^\s]+)/.exec(stderr)?.[1];}},'endpoint');
  ws=new WebSocket(endpoint);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
  ws.addEventListener('message',ev=>{const data=JSON.parse(ev.data);if(data.id&&requests.has(data.id)){const r=requests.get(data.id);requests.delete(data.id);clearTimeout(r.timer);data.error?r.reject(Error(data.error.message)):r.resolve(data.result);}if(data.method==='Runtime.exceptionThrown')exceptions.push(data.params.exceptionDetails.text);});
  function call(method,params={},sessionId){return new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{requests.delete(id);reject(Error('CDP '+method));},7000);requests.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
  async function evaluate(s,expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},s);if(r.exceptionDetails)throw Error('Evaluation failed: '+expression.slice(0,120));return r.result.value;}
  async function page(width){
   const {targetId}=await call('Target.createTarget',{url:'about:blank'}),{sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
   await call('Runtime.enable',{},sessionId);await call('Page.enable',{},sessionId);await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false},sessionId);
   await call('Page.navigate',{url:base+'/games/chess-arena/'},sessionId);
   await until(()=>evaluate(sessionId,'document.querySelectorAll(".sq").length===64'),'board');
   assert(await evaluate(sessionId,'innerWidth==='+width+'&&document.documentElement.scrollWidth<=innerWidth'));return sessionId;
  }
  const a=await page(1000),b=await page(390),$=id=>'document.getElementById('+JSON.stringify(id)+')';
  const idx=s=>(8-Number(s[1]))*8+s.charCodeAt(0)-97,sq=s=>'document.querySelector('+JSON.stringify('[data-square="'+idx(s)+'"]')+')';
  const move=(p,from,to)=>evaluate(p,sq(from)+'.click();'+sq(to)+'.click()');
  assert(await evaluate(a,sq('e7')+'.disabled'));
  await evaluate(a,sq('e2')+'.click()');assert(await evaluate(a,sq('e4')+'.classList.contains("target")'));
  await evaluate(a,$('cancel')+'.click()');assert(!await evaluate(a,sq('e4')+'.classList.contains("target")'));
  await move(a,'e2','e4');await move(a,'e7','e5');
  assert(await evaluate(a,$('history')+'.textContent.includes("e4") && '+$('history')+'.textContent.includes("e5")'));
  await call('Page.reload',{},a);
  await until(()=>evaluate(a,$('notice')+'.textContent.includes("revalidadas")&&'+$('history')+'.textContent.includes("e5")'),'restore');
  await evaluate(a,'window.confirm=()=>true;'+$('new')+'.click()');
  for(const [from,to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']])await move(a,from,to);
  assert(await evaluate(a,$('status')+'.textContent.includes("Pretas venceram") && [...document.querySelectorAll(".sq")].every(x=>x.disabled)'));
  for(const [from,to] of [['a2','a4'],['h7','h5'],['a4','a5'],['h5','h4'],['a5','a6'],['h4','h3'],['a6','b7'],['h3','g2'],['b7','a8']])await move(b,from,to);
  assert(await evaluate(b,'!'+$('promotion')+'.hidden && document.querySelectorAll("[data-promotion]").length===4'));
  await evaluate(b,'document.querySelector("[data-promotion=n]").click()');
  assert(await evaluate(b,sq('a8')+'.getAttribute("aria-label").includes("cavalo branco")'));
  assert(await evaluate(b,'document.documentElement.scrollWidth<=innerWidth'));
  assert.deepEqual(exceptions,[]);
  console.log('Chess browser smoke: real 1000px + 390px, legal moves, selection, reload, checkmate, promotion choices, no overflow or JS exceptions.');
 }finally{if(ws)ws.close();if(child){child.kill();await delay(300);}for(const r of requests.values()){clearTimeout(r.timer);r.reject(Error('Browser closed'));}server.closeAllConnections();await new Promise(resolve=>server.close(resolve));try{rmSync(profile,{recursive:true,force:true});}catch{}}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});

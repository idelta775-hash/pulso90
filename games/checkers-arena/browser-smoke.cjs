'use strict';
const {createServer}=require('node:http');
const {spawn}=require('node:child_process');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const assert=require('node:assert/strict');
const browser=process.env.BROWSER_PATH;
if(!browser)throw Error('Set BROWSER_PATH to a Chromium headless-shell executable');
const width=Number(process.env.VIEWPORT_WIDTH||1000);
if(!Number.isInteger(width)||width<320||width>2000)throw Error('Invalid viewport width');
const script=`<script>
(async()=>{
 const q=id=>document.getElementById(id),sq=i=>document.querySelector('[data-square="'+i+'"]');
 const assert=(ok,msg)=>{if(!ok)throw Error(msg);},wait=ms=>new Promise(r=>setTimeout(r,ms));
 try{
  assert(document.querySelectorAll('.sq').length===64,'board');
  assert(q('count1').textContent==='12'&&q('count2').textContent==='12','initial material');
  assert(innerWidth===${width},'unexpected viewport '+innerWidth);
  assert(document.documentElement.scrollWidth<=innerWidth,'viewport overflow');
  q('mode').value='local';q('mode').dispatchEvent(new Event('change'));
  sq(40).click();assert(sq(33).classList.contains('target'),'highlight');
  q('cancel').click();assert(!sq(33).classList.contains('target'),'cancel');
  sq(40).click();sq(33).click();assert(q('ply').textContent.endsWith('1'),'local first move');
  sq(17).click();sq(24).click();assert(q('ply').textContent.endsWith('2'),'local second move');
  q('mode').value='cpu';q('mode').dispatchEvent(new Event('change'));
  sq(40).click();sq(33).click();assert(q('ply').textContent.endsWith('1'),'CPU human move');
  await wait(500);assert(q('ply').textContent.endsWith('2'),'CPU reply');
  q('new').click();sq(40).click();sq(33).click();q('new').click();
  await wait(500);assert(q('ply').textContent.endsWith('0'),'reset cancels CPU');
  document.body.dataset.checkersSmoke='passed';
 }catch(e){document.body.dataset.checkersSmoke='failed';document.body.dataset.checkersError=e.message;}
})();
</script>`;
const server=createServer((req,res)=>{
 const files={'/':'index.html','/game.js':'game.js','/engine.js':'engine.js'};
 const file=files[req.url];if(!file){res.writeHead(404);return res.end();}
 let data=readFileSync(join(__dirname,file),'utf8');
 if(file==='index.html')data=data.replace('</body>',script+'</body>');
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');res.end(data);
});
const profile=mkdtempSync(join(tmpdir(),'pulso-damas-'));
server.listen(0,'127.0.0.1',()=>{
 const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--window-size='+width+',900','--virtual-time-budget=3500','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],{windowsHide:true});
 let out='',err='',done=false;
 const timeout=setTimeout(()=>{child.kill();finish(Error('Browser timeout'));},30000);
 const finish=e=>{if(done)return;done=true;clearTimeout(timeout);server.close();try{rmSync(profile,{recursive:true,force:true});}catch{}if(e){console.error(e.message);process.exitCode=1;}else console.log('Browser smoke: 11 checks passed (Chromium headless, '+width+'px viewport).');};
 child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
 child.on('error',finish);child.on('close',code=>{try{assert.equal(code,0,err.slice(-1000));assert(out.includes('data-checkers-smoke="passed"'),out.match(/data-checkers-error="[^"]*"/)?.[0]||('Browser smoke marker not found; stdout='+out.slice(0,600)+' stderr='+err.slice(-1200)));finish();}catch(e){finish(e);}});
});

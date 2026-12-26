'use strict';
const {createServer}=require('node:http'),{spawn}=require('node:child_process'),{readFileSync,mkdtempSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const browser=process.env.BROWSER_PATH,width=Number(process.env.VIEWPORT_WIDTH||1000);
if(!browser||!Number.isInteger(width)||width<320||width>2000)throw Error('Set BROWSER_PATH and valid VIEWPORT_WIDTH');
const key='pulso90.tournament.lab.v1';
const script=`<script>
(async()=>{
 const q=id=>document.getElementById(id),sq=i=>document.querySelector('[data-square="'+i+'"]'),fixture=()=>document.querySelector('[data-match-id]');
 const assert=(ok,msg)=>{if(!ok)throw Error(msg);},wait=ms=>new Promise(r=>setTimeout(r,ms));
 try{
  assert(innerWidth===${width},'viewport '+innerWidth);
  assert(document.documentElement.scrollWidth<=innerWidth,'overflow');
  if(sessionStorage.getItem('smokePhase')==='reload'){
   assert(!q('event').hidden&&q('progress').textContent.includes('1 de 1'),'reloaded completed tournament');
   assert(q('notice').textContent.includes('revalidados'),'revalidated notice');
   assert(q('standings').rows[0].cells[6].textContent!=='0','restored points');
   fixture().click();assert(q('matchPly').textContent.startsWith('Jogada 0'),'restored replay');
   document.body.dataset.tournamentSmoke='passed';return;
  }
  window.confirm=()=>true;
  q('names').value='Ana\\nBia';q('mode').value='local';q('entry').requestSubmit();
  assert(q('progress').textContent.startsWith('0 de 1'),'local fixture');
  assert(q('standings').rows.length===2,'two participants');
  fixture().click();assert(document.querySelectorAll('.sq').length===64,'board');
  sq(40).click();assert(sq(33).classList.contains('target'),'legal destination');
  sq(33).click();assert(q('matchPly').textContent==='Jogada 1','local turn');
  assert(q('progress').textContent.startsWith('0 de 1'),'no early score');
  sq(17).click();q('cancelSelection').click();assert(!sq(24).classList.contains('target'),'cancel selection');
  q('closeMatch').click();q('reset').click();assert(!q('setup').hidden,'explicit reset');
  q('names').value='CPU A\\nCPU B';q('mode').value='simulation';q('entry').requestSubmit();
  assert(q('title').textContent==='Torneio simulado','simulation label');
  fixture().click();
  for(let i=0;i<100&&!q('progress').textContent.startsWith('1 de 1');i++)await wait(50);
  assert(q('progress').textContent.startsWith('1 de 1'),'completed simulation');
  assert(q('notice').textContent.includes('validado'),'validated result');
  assert(q('standings').rows[0].cells[6].textContent!=='0','points assigned');
  const saved=JSON.parse(localStorage.getItem('${key}'));assert(saved.entries.length===1&&saved.entries[0].replay.length>1,'persisted replay');
  const final=q('matchPly').textContent;q('prev').click();assert(q('matchPly').textContent!==final,'replay backwards');
  q('next').click();assert(q('matchPly').textContent===final,'replay forwards');
  q('closeMatch').click();fixture().click();assert(q('matchPly').textContent.startsWith('Jogada 0'),'open replay');
  q('next').click();assert(q('matchPly').textContent.startsWith('Jogada 1'),'step replay');
  assert(document.documentElement.scrollWidth<=innerWidth,'active overflow');
  sessionStorage.setItem('smokePhase','reload');location.reload();
 }catch(e){document.body.dataset.tournamentSmoke='failed';document.body.dataset.tournamentError=e.message;}
})();
</script>`;
const map={'/':join(__dirname,'index.html'),'/core.js':join(__dirname,'core.js'),'/app.js':join(__dirname,'app.js'),'/checkers-arena/engine.js':join(__dirname,'../checkers-arena/engine.js')};
const server=createServer((req,res)=>{const f=map[req.url];if(!f){res.writeHead(404);return res.end();}let data=readFileSync(f,'utf8');if(req.url==='/')data=data.replace('</body>',script+'</body>');res.setHeader('Content-Type',req.url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8');res.end(data);});
const profile=mkdtempSync(join(tmpdir(),'pulso-tournament-'));
server.listen(0,'127.0.0.1',()=>{
 const child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--window-size='+width+',900','--virtual-time-budget=15000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],{windowsHide:true});
 let out='',err='',done=false;
 const timer=setTimeout(()=>{child.kill();finish(Error('Timeout'));},40000);
 function finish(e){if(done)return;done=true;clearTimeout(timer);server.close();try{rmSync(profile,{recursive:true,force:true});}catch{}if(e){console.error(e.message);process.exitCode=1;}else console.log('Tournament browser smoke passed, real viewport '+width+'px, local game, simulation, replay and reload.');}
 child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);child.on('error',finish);
 child.on('close',code=>finish(code===0&&out.includes('data-tournament-smoke="passed"')?null:Error(out.match(/data-tournament-error="[^"]*"/)?.[0]||('No pass marker: '+out.slice(-650)+' stderr '+err.slice(-400)))));
});

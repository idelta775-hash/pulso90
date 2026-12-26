'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync,existsSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {DatabaseSync}=require('node:sqlite');
const {SqliteCheckpoint}=require('./persistence.cjs'),{MatchStore}=require('./match-store.cjs');
const E=require('../checkers-arena/engine.js'),T=require('../tournament-core/core.js');
const cmd=(path,expectedRevision=0,commandId='command-01')=>({commandId,expectedRevision,path});
const status=(fn,code)=>assert.throws(fn,e=>e.code===code);
function workspace(t){
 const dir=mkdtempSync(join(tmpdir(),'pulso-arena-persist-')),file=join(dir,'arena.sqlite'),opened=new Set();
 function open(options={}){
  const repository=new SqliteCheckpoint(file);opened.add(repository);
  try{return {repository,store:new MatchStore({repository,...options})};}catch(e){repository.close();opened.delete(repository);throw e;}
 }
 function close(repository){if(opened.delete(repository))repository.close();}
 t.after(()=>{for(const r of opened)r.close();rmSync(dir,{recursive:true,force:true});});
 return {file,open,close};
}
function pair(store){const a=store.create({name:'Ana'}),b=store.join({name:'Bia',invite:a.invite});return {a,b,id:a.match.id};}
test('waiting invitation and original seat restored; no raw credentials stored',t=>{
 const w=workspace(t),first=w.open(),a=first.store.create({name:'Ana'}),raw=JSON.stringify(first.repository.load().data);
 assert(!raw.includes(a.token));assert(!raw.includes(a.invite));assert.equal(first.repository.load().data.matches[0].inviteHash.length,64);
 w.close(first.repository);const second=w.open();assert.equal(second.store.get(a.match.id,a.token).phase,'waiting');
 const b=second.store.join({name:'Bia',invite:a.invite});assert.equal(b.match.phase,'playing');
 assert(!JSON.stringify(second.repository.load().data).includes(b.token));status(()=>second.store.join({name:'C',invite:a.invite}),'invite_not_found');
});
test('accepted commands, board, seat hashes and idempotence survive reopen',t=>{
 const w=workspace(t),first=w.open(),{a,b,id}=pair(first.store),m=cmd([40,33]);
 first.store.move(id,a.token,m);first.store.move(id,b.token,cmd([17,24],1,'command-02'));const expected=first.store.get(id,b.token);
 w.close(first.repository);const second=w.open();
 assert.deepEqual(second.store.get(id,b.token),expected);
 assert.equal(second.store.move(id,a.token,m).ackRevision,1);assert.equal(second.store.get(id,a.token).revision,2);
 status(()=>second.store.move(id,a.token,cmd([42,35])),'command_conflict');
 status(()=>second.store.get(id,'a'.repeat(64)),'unauthorized');
});
test('terminal replay rebuilt from legal journal and accepted by tournament',t=>{
 const w=workspace(t),first=w.open(),{a,b,id}=pair(first.store);let state=E.create();
 while(state.winner===null&&state.ply<512){const path=E.chooseMove(state,1),secret=state.turn===1?a.token:b.token;first.store.move(id,secret,cmd(path,state.ply,'command-'+String(state.ply).padStart(4,'0')));state=E.apply(state,path);}
 const before=first.store.replay(id,a.token);assert.notEqual(state.winner,null);w.close(first.repository);
 const second=w.open(),restored=second.store.replay(id,b.token);assert.deepEqual(restored,before);
 const tr=T.create({names:['Ana','Bia']});assert.equal(T.submit(tr,tr.fixtures[0].id,restored.replay).results.length,1);
});
test('future ruleset and forged winner fields are refused on startup',t=>{
 const w=workspace(t),first=w.open();pair(first.store);const original=first.repository.load();
 first.repository.commit(original.generation,{...original.data,ruleset:'future'});w.close(first.repository);assert.throws(()=>w.open());
 const repair=new SqliteCheckpoint(w.file),bad=repair.load();repair.commit(bad.generation,{...original.data,matches:original.data.matches.map(m=>({...m,winner:1}))});repair.close();assert.throws(()=>w.open());
});
test('corrupted legal journal is refused without rewriting checkpoint',t=>{
 const w=workspace(t),first=w.open(),{a,id}=pair(first.store);first.store.move(id,a.token,cmd([40,33]));
 const snap=first.repository.load();snap.data.matches[0].journal[0].path=[17,24];const gen=first.repository.commit(snap.generation,snap.data);w.close(first.repository);
 assert.throws(()=>w.open());const verify=new SqliteCheckpoint(w.file);assert.equal(verify.load().generation,gen);assert.deepEqual(verify.load().data,snap.data);verify.close();
});
test('pruned rooms and consumed invite do not reappear on restart',t=>{
 let now=0;const w=workspace(t),first=w.open({clock:()=>now,ttlMs:50}),{a,id}=pair(first.store);now=51;
 status(()=>first.store.get(id,a.token),'match_not_found');assert.equal(first.repository.load().data.matches.length,0);w.close(first.repository);
 const second=w.open({clock:()=>now,ttlMs:50});status(()=>second.store.get(id,a.token),'match_not_found');status(()=>second.store.join({name:'C',invite:a.invite}),'invite_not_found');
});
test('stale second writer cannot overwrite SQLite generation',t=>{
 const w=workspace(t),first=w.open(),second=w.open(),a=first.store.create({name:'Ana'});
 status(()=>second.store.create({name:'Other'}),'storage_conflict');status(()=>second.store.get(a.match.id,a.token),'storage_conflict');
 w.close(second.repository);const third=w.open();assert.equal(third.store.get(a.match.id,a.token).white,'Ana');
});
test('write failure before commit leaves state, invitation and command unchanged',t=>{
 const w=workspace(t),{repository:repo}=w.open();let broken=false;
 const adapter={load:()=>repo.load(),assertCurrent:g=>repo.assertCurrent(g),commit:(g,d)=>{if(broken)throw Error('injected write failure');return repo.commit(g,d);}};
 const store=new MatchStore({repository:adapter}),a=store.create({name:'Ana'});broken=true;
 status(()=>store.join({name:'Bia',invite:a.invite}),'storage_unavailable');assert.equal(store.get(a.match.id,a.token).phase,'waiting');
 broken=false;store.join({name:'Bia',invite:a.invite});broken=true;
 const m=cmd([40,33]);status(()=>store.move(a.match.id,a.token,m),'storage_unavailable');assert.equal(store.get(a.match.id,a.token).revision,0);
 broken=false;assert.equal(store.move(a.match.id,a.token,m).ackRevision,1);
});
test('ambiguous commit fails closed until reload; retry is idempotent',t=>{
 const dir=mkdtempSync(join(tmpdir(),'pulso-ambiguous-')),file=join(dir,'arena.sqlite');let repo=new SqliteCheckpoint(file),uncertain=false;
 try{
 const adapter={load:()=>repo.load(),assertCurrent:g=>repo.assertCurrent(g),commit:(g,d)=>{const n=repo.commit(g,d);if(uncertain)throw Error('injected lost acknowledgement');return n;}};
 const store=new MatchStore({repository:adapter}),{a,id}=pair(store),m=cmd([40,33]);uncertain=true;
 status(()=>store.move(id,a.token,m),'storage_unavailable');status(()=>store.get(id,a.token),'storage_conflict');
 repo.close();repo=new SqliteCheckpoint(file);const recovered=new MatchStore({repository:repo});
 assert.equal(recovered.move(id,a.token,m).ackRevision,1);assert.equal(recovered.get(id,a.token).revision,1);
 }finally{repo.close();rmSync(dir,{recursive:true,force:true});}
});
test('malformed SQLite payload rejected and not reset',t=>{
 const w=workspace(t),first=w.open();pair(first.store);const gen=first.repository.load().generation;w.close(first.repository);
 const db=new DatabaseSync(w.file);db.prepare('UPDATE arena_checkpoint SET payload=? WHERE id=1').run('{bad');db.close();
 assert.throws(()=>w.open());const check=new DatabaseSync(w.file);assert.equal(check.prepare('SELECT generation FROM arena_checkpoint WHERE id=1').get().generation,gen);check.close();
});
async function startChild(file){
 const script="const {SqliteCheckpoint}=require('./persistence.cjs');const {MatchStore}=require('./match-store.cjs');const {createArenaServer}=require('./server.cjs');const db=new SqliteCheckpoint(process.argv[1]);const server=createArenaServer({store:new MatchStore({repository:db})});server.listen(0,'127.0.0.1',()=>console.log('PORT='+server.address().port));";
 const child=spawn(process.execPath,['-e',script,file],{cwd:__dirname,windowsHide:true});let out='',err='';
 const port=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{child.kill();reject(Error('Child startup timeout'));},10000);
  child.stdout.on('data',chunk=>{out+=chunk;const match=/PORT=(\d+)/.exec(out);if(match){clearTimeout(timer);resolve(Number(match[1]));}});
  child.stderr.on('data',chunk=>err+=chunk);
  child.on('error',e=>{clearTimeout(timer);reject(e);});
  child.on('exit',code=>{clearTimeout(timer);reject(Error('Child exited '+code+' '+err.slice(-400)));});
 });
 return {child,base:'http://127.0.0.1:'+port};
}
async function stopChild(p){if(!p||p.child.exitCode!==null||p.child.signalCode!==null)return;const exited=once(p.child,'exit');p.child.kill();await exited;}
async function request(p,route,body,token){
 const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(p.base+route,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
 return {status:res.status,data:await res.json()};
}
test('abrupt real process termination restores HTTP room and acknowledges prior move', {timeout:30000},async t=>{
 const w=workspace(t);let child;
 try{
  child=await startChild(w.file);
  const h=await request(child,'/health');assert.equal(h.data.storage,'sqlite-lab');
  const a=(await request(child,'/api/matches',{name:'Ana'})).data,b=(await request(child,'/api/matches/join',{name:'Bia',invite:a.invite})).data;
  const route='/api/matches/'+a.match.id,m=cmd([40,33]);
  assert.equal((await request(child,route+'/moves',m,a.token)).status,200);
  await stopChild(child);child=null;assert(existsSync(w.file));
  child=await startChild(w.file);
  const restored=await request(child,route,undefined,b.token);assert.equal(restored.data.revision,1);assert.equal(restored.data.board[33],1);
  const retry=await request(child,route+'/moves',m,a.token);assert.equal(retry.data.ackRevision,1);assert.equal(retry.data.match.revision,1);
  assert.equal((await request(child,route+'/moves',cmd([17,24],1,'command-02'),b.token)).data.match.revision,2);
  await stopChild(child);child=null;
  const db=new DatabaseSync(w.file);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');db.close();
 }finally{await stopChild(child);}
});
test('HTTP health reports stale checkpoint rather than false readiness',async t=>{const w=workspace(t),first=w.open(),second=w.open();const {createArenaServer}=require('./server.cjs'),server=createArenaServer({store:second.store});try{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+'/health';assert.equal((await fetch(url)).status,200);first.store.create({name:'Ana'});const res=await fetch(url);assert.equal(res.status,503);assert.equal((await res.json()).error,'storage_conflict');}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}});

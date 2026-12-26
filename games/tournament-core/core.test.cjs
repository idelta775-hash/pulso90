const test=require('node:test'),assert=require('node:assert/strict');
const T=require('./core.js'),E=require('../checkers-arena/engine.js');
const create=(n=4,mode='local')=>T.create({names:Array.from({length:n},(_,i)=>'Player '+(i+1)),mode});
function auto(a,b){
  let s=E.create();const replay=[];
  while(s.winner===null&&replay.length<T.MAX_PLIES){const m=E.chooseMove(s,s.turn===1?a:b);replay.push(m);s=E.apply(s,m);}
  assert.notEqual(s.winner,null);return {replay,winner:s.winner};
}
const whiteWin=auto(2,1),blackWin=auto(1,1),draw=auto(3,3);
test('all supported player counts have complete unique round robin and no collisions',()=>{
 for(let n=2;n<=12;n++){
  const s=create(n),pairs=new Set(),rounds=new Map(),colors=new Map(s.players.map(p=>[p.id,0]));
  assert.equal(s.fixtures.length,n*(n-1)/2);
  for(const f of s.fixtures){
   const pair=[f.white,f.black].sort().join(':');assert(!pairs.has(pair));pairs.add(pair);
   const used=rounds.get(f.round)||new Set();assert(!used.has(f.white)&&!used.has(f.black));used.add(f.white);used.add(f.black);rounds.set(f.round,used);
   colors.set(f.white,colors.get(f.white)+1);colors.set(f.black,colors.get(f.black)-1);
  }
  assert.equal(rounds.size,n%2?n:n-1);for(const used of rounds.values())assert.equal(used.size,n-n%2);
  for(const diff of colors.values())assert(Math.abs(diff)<=1);
 }
});
test('reject too few, too many and malformed names',()=>{
 for(const names of [[],['one'],Array(13).fill('x'),['x',''],['x',null],['x','a'.repeat(33)],['x','a\n'],['x','a\u202e'],Array(2)])assert.throws(()=>T.create({names}));
});
test('name normalization and uniqueness are case insensitive',()=>{
 assert.throws(()=>T.create({names:[' Alice ','alice']}));
 assert.throws(()=>T.create({names:['Ａ','A']}));
 assert.equal(T.create({names:['  Ana   Lima ','Bia']}).players[0].name,'Ana Lima');
});
test('unknown game and mode rejected',()=>{assert.throws(()=>T.create({names:['a','b'],game:'pool'}));assert.throws(()=>create(2,'other'));});
test('simulation and local modes remain distinct in snapshot',()=>{for(const m of ['local','simulation'])assert.equal(T.snapshot(create(2,m)).mode,m);});
test('initial ranking ties all players',()=>{assert(T.standings(create()).every(p=>p.rank===1&&p.points===0&&p.played===0));});
test('white wins are derived from actual legal replay',()=>{const s=create(2),f=s.fixtures[0],n=T.submit(s,f.id,whiteWin.replay);assert.equal(n.results[0].winner,f.white);assert.equal(T.standings(n)[0].points,3);assert.equal(s.results.length,0);});
test('black wins map to correct paired player',()=>{const s=create(2),f=s.fixtures[0],n=T.submit(s,f.id,blackWin.replay);assert.equal(n.results[0].winner,f.black);assert.equal(T.standings(n)[0].id,f.black);});
test('verified draws award one point each',()=>{const s=create(2),n=T.submit(s,s.fixtures[0].id,draw.replay);assert.equal(n.results[0].winner,null);assert(T.standings(n).every(p=>p.draws===1&&p.points===1&&p.rank===1));});
test('unfinished, empty, overlong, and forged results rejected',()=>{const s=create(2),id=s.fixtures[0].id;for(const r of [[],whiteWin.replay.slice(0,-1),{winner:1},Array(513).fill([40,33]),null])assert.throws(()=>T.submit(s,id,r));});
test('illegal action and extra play after terminal rejected',()=>{const s=create(2),id=s.fixtures[0].id;assert.throws(()=>T.submit(s,id,[[40,41],...whiteWin.replay]));assert.throws(()=>T.submit(s,id,[...whiteWin.replay,[40,33]]));});
test('unknown match rejected',()=>{assert.throws(()=>T.submit(create(),'r99m99',whiteWin.replay));});
test('duplicate identical submission idempotent, conflicting replay rejected',()=>{const s=create(2),id=s.fixtures[0].id,n=T.submit(s,id,whiteWin.replay);assert.equal(T.submit(n,id,JSON.parse(JSON.stringify(whiteWin.replay))),n);assert.throws(()=>T.submit(n,id,blackWin.replay));});
test('caller replay cannot mutate retained result',()=>{const s=create(2),r=structuredClone(whiteWin.replay),n=T.submit(s,s.fixtures[0].id,r);r[0][0]=0;assert.notEqual(n.results[0].replay[0][0],0);assert(Object.isFrozen(n.results[0].replay[0]));});
test('unrecognized and cloned states cannot be submitted',()=>{const s=create();assert.throws(()=>T.submit({...s},s.fixtures[0].id,whiteWin.replay));assert.throws(()=>T.standings({}));});
test('full tournament conserves points and counts',()=>{let s=create(5);for(const [i,f] of s.fixtures.entries())s=T.submit(s,f.id,[whiteWin,blackWin,draw][i%3].replay);const rows=T.standings(s);assert(rows.every(p=>p.played===4&&p.played===p.wins+p.draws+p.losses));assert.equal(rows.reduce((a,p)=>a+p.wins,0),rows.reduce((a,p)=>a+p.losses,0));assert.equal(rows.reduce((a,p)=>a+p.points,0),s.results.reduce((a,r)=>a+(r.winner===null?2:3),0));});
test('snapshot round trip recomputes outcomes and standings',()=>{let s=create(3,'simulation');for(const f of s.fixtures)s=T.submit(s,f.id,blackWin.replay);const n=T.restore(JSON.parse(JSON.stringify(T.snapshot(s))));assert.deepEqual(n,s);assert.deepEqual(T.standings(n),T.standings(s));});
test('snapshot cannot inject winner or score',()=>{const s=create(2),id=s.fixtures[0].id,d=T.snapshot(T.submit(s,id,whiteWin.replay));d.entries[0].winner='p99';d.points=9999;assert.equal(T.restore(d).results[0].winner,s.fixtures[0].white);});
test('duplicate, invalid version and incomplete snapshot rejected',()=>{let s=create(3),id=s.fixtures[0].id,d=T.snapshot(T.submit(s,id,whiteWin.replay));assert.throws(()=>T.restore({...d,version:99}));assert.throws(()=>T.restore({...d,entries:[d.entries[0],d.entries[0]]}));assert.throws(()=>T.restore({...d,entries:[{matchId:id,replay:whiteWin.replay.slice(0,2)}]}));});
test('ranking uses wins then shares equal rank and skips positions',()=>{let s=create(4);for(const f of s.fixtures)s=T.submit(s,f.id,draw.replay);assert(T.standings(s).every(p=>p.rank===1&&p.points===3));});
test('snapshot is independent of immutable in-memory tournament',()=>{const s=create(2),d=T.snapshot(s);d.names[0]='changed';assert.equal(s.players[0].name,'Player 1');});
test('snapshot requires explicit supported ruleset, mode and game',()=>{const d=T.snapshot(create(2));assert.equal(d.ruleset,'checkers-lab-v1');for(const patch of [{ruleset:'future'},{ruleset:undefined},{mode:undefined},{game:undefined},{game:'pool'}])assert.throws(()=>T.restore({...d,...patch}));});
test('maximum tournament restores all 66 completed games',()=>{let s=create(12,'simulation');for(const [i,f] of s.fixtures.entries())s=T.submit(s,f.id,[whiteWin,blackWin,draw][i%3].replay);const d=T.snapshot(s),n=T.restore(JSON.parse(JSON.stringify(d)));assert.equal(n.results.length,66);assert(T.standings(n).every(p=>p.played===11));assert.deepEqual(T.standings(n),T.standings(s));});

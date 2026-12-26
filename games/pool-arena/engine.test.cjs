const test=require('node:test');const assert=require('node:assert/strict');const E=require('./engine.js');
test('rack starts with 16 balls and unique ids',()=>{const b=E.rack();assert.equal(b.length,16);assert.equal(new Set(b.map(x=>x.id)).size,16);assert.equal(b.filter(x=>x.kind==='cue').length,1)});
test('shot applies velocity only when all balls stopped',()=>{const b=E.rack();assert.equal(E.shoot(b,0,50),true);assert.ok(b[0].vx>0);b[1].vx=20;assert.equal(E.shoot(b,0,50),false)});
test('balls lose speed and stop',()=>{const b=E.rack();b[0].vx=10;for(let i=0;i<1000;i++)E.step(b,1/60);assert.ok(E.speed(b[0])<4)});
test('collision transfers motion to object ball',()=>{const b=[{id:0,kind:'cue',x:100,y:100,vx:100,vy:0},{id:1,kind:'solid',x:125,y:100,vx:0,vy:0}];E.step(b,0.03);assert.ok(b[1].vx>0)});
test('eight ball before clearing group loses',()=>{const balls=E.rack();const s=E.resolveShot({balls,groups:['solid','stripe'],turn:0},[8],0);assert.equal(s.over,true);assert.equal(s.winner,1)});
test('eight ball after clearing group wins',()=>{const balls=E.rack();for(const b of balls)if(b.kind==='solid')b.potted=true;const s=E.resolveShot({balls,groups:['solid','stripe'],turn:0},[8],0);assert.equal(s.over,true);assert.equal(s.winner,0)});
test('first object ball assigns opposite groups',()=>{const balls=E.rack();const s=E.resolveShot({balls,groups:[null,null],turn:0},[1],0);assert.equal(s.groups[0],'solid');assert.equal(s.groups[1],'stripe')});


test('pocketed ball is removed from active play',()=>{const b=[{id:0,kind:'cue',x:30,y:30,vx:0,vy:0}];const p=E.step(b,1/60);assert.deepEqual(p,[0]);assert.equal(b[0].potted,true)});
test('rail collision reflects velocity',()=>{const b=[{id:0,kind:'cue',x:25,y:250,vx:-100,vy:0}];E.step(b,0.03);assert.ok(b[0].vx>0);assert.ok(b[0].x>=E.R+12)});
test('missed shot passes turn to opponent',()=>{const balls=E.rack();const s=E.resolveShot({balls,groups:[null,null],turn:0},[],0);assert.equal(s.turn,1);assert.match(s.message,/vez passa/i)});
test('potted group ball retains shooter turn',()=>{const balls=E.rack();const s=E.resolveShot({balls,groups:['solid','stripe'],turn:0},[1],0);assert.equal(s.turn,0)});

test('scratch respawns cue ball at a safe position',()=>{const balls=E.rack();const cue=balls[0];cue.potted=true;const obstacle=balls.find(b=>b.id===1);obstacle.x=230;obstacle.y=250;assert.equal(E.respawnCue(balls),true);assert.equal(cue.potted,false);assert.ok(Math.hypot(cue.x-obstacle.x,cue.y-obstacle.y)>E.R*2+3);assert.equal(E.speed(cue),0)});

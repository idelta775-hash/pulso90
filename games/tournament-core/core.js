(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('../checkers-arena/engine.js'));
  else root.TournamentCore=factory(root.CheckersEngine);
})(typeof globalThis!=='undefined'?globalThis:this,function(Checkers){
  'use strict';
  const VERSION=1,MAX_PLAYERS=12,MAX_PLIES=512;
  const known=new WeakSet();
  const freeze=(x)=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
  const seal=(s)=>{freeze(s);known.add(s);return s;};
  const requireState=s=>{if(!known.has(s))throw Error('Invalid tournament state');};
  const cleanNames=names=>{
    if(!Array.isArray(names)||names.length<2||names.length>MAX_PLAYERS)throw Error('Use 2 to 12 players');
    const normalized=Array.from(names,name=>{
      if(typeof name!=='string')throw Error('Invalid player name');
      const value=name.normalize('NFKC').trim().replace(/\s+/gu,' ');
      if(!value||value.length>32||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name))throw Error('Invalid player name');
      return value;
    });
    if(new Set(normalized.map(x=>x.toLocaleLowerCase('pt-BR'))).size!==normalized.length)throw Error('Duplicate player names');
    return normalized;
  };
  const adapters=Object.freeze({
    checkers:Object.freeze({
      ruleset: 'checkers-lab-v1',
      replay(paths){
        if(!Array.isArray(paths)||!paths.length||paths.length>MAX_PLIES)throw Error('Invalid replay length');
        let state=Checkers.create();
        const replay=[];
        for(const path of paths){
          if(!Array.isArray(path)||path.length<2||path.length>13||Array.from(path).some(i=>!Checkers.playable(i)))throw Error('Invalid replay move');
          if(state.winner!==null)throw Error('Replay continues after game over');
          const move=path.slice();state=Checkers.apply(state,move);replay.push(move);
        }
        if(state.winner===null)throw Error('Replay is not a completed game');
        return {winner:state.winner,reason:state.reason,plies:state.ply,replay};
      }
    })
  });
  function create({names,mode='local',game='checkers'}={}){
    if(!['local','simulation'].includes(mode)||typeof game!=='string'||!Object.hasOwn(adapters,game))throw Error('Invalid tournament mode or game');
    const players=cleanNames(names).map((name,i)=>({id:'p'+(i+1),name}));
    const n=players.length,ring=players.map((_,i)=>i),fixtures=[];
    if(n%2)ring.push(-1);
    const oddCycle=n%2?n:n+1;
    for(let r=0;r<ring.length-1;r++){
      let slot=0;
      for(let i=0;i<ring.length/2;i++){
        const a=ring[i],b=ring[ring.length-1-i];
        if(a<0||b<0)continue;
        const aFirst=(b-a+oddCycle)%oddCycle<=Math.floor(oddCycle/2);
        fixtures.push({id:'r'+(r+1)+'m'+(++slot),round:r+1,white:players[aFirst?a:b].id,black:players[aFirst?b:a].id});
      }
      ring.splice(1,0,ring.pop());
    }
    return seal({version:VERSION,game,ruleset:adapters[game].ruleset,mode,players,fixtures,results:[]});
  }
  function submit(s,matchId,replay){
    requireState(s);
    if(typeof matchId!=='string')throw Error('Invalid match');
    const f=s.fixtures.find(x=>x.id===matchId);if(!f)throw Error('Unknown match');
    const validated=adapters[s.game].replay(replay);
    const previous=s.results.find(x=>x.matchId===matchId);
    if(previous){
      if(JSON.stringify(previous.replay)===JSON.stringify(validated.replay))return s;
      throw Error('Match already has a different replay');
    }
    const res={matchId,winner:validated.winner===0?null:validated.winner===1?f.white:f.black,
      reason:validated.reason,plies:validated.plies,replay:validated.replay};
    return seal({...s,results:[...s.results,res]});
  }
  function standings(s){
    requireState(s);
    const table=s.players.map(p=>({...p,played:0,wins:0,draws:0,losses:0,points:0}));
    const byId=new Map(table.map(p=>[p.id,p]));
    for(const r of s.results){
      const f=s.fixtures.find(x=>x.id===r.matchId),a=byId.get(f.white),b=byId.get(f.black);
      a.played++;b.played++;
      if(r.winner===null){a.draws++;b.draws++;a.points++;b.points++;}
      else{const [w,l]=r.winner===a.id?[a,b]:[b,a];w.wins++;w.points+=3;l.losses++;}
    }
    table.sort((a,b)=>b.points-a.points||b.wins-a.wins);
    return table.map((p,i)=>({...p,rank:i&&p.points===table[i-1].points&&p.wins===table[i-1].wins?0:i+1})).map((p,i,arr)=>{
      if(p.rank)return p;
      let j=i-1;while(!arr[j].rank)j--;return {...p,rank:arr[j].rank};
    });
  }
  function snapshot(s){
    requireState(s);
    return {version:VERSION,game:s.game,ruleset:s.ruleset,mode:s.mode,names:s.players.map(p=>p.name),
      entries:s.results.map(r=>({matchId:r.matchId,replay:r.replay.map(path=>path.slice())}))};
  }
  function restore(data){
    if(!data||data.version!==VERSION||!Array.isArray(data.entries)||!['local','simulation'].includes(data.mode)||typeof data.game!=='string'||!Object.hasOwn(adapters,data.game)||data.ruleset!==adapters[data.game].ruleset)throw Error('Invalid tournament snapshot');
    let state=create({names:data.names,mode:data.mode,game:data.game});
    if(data.entries.length>state.fixtures.length)throw Error('Too many results');
    const seen=new Set();
    for(const entry of data.entries){
      if(!entry||seen.has(entry.matchId))throw Error('Duplicate snapshot result');
      seen.add(entry.matchId);state=submit(state,entry.matchId,entry.replay);
    }
    return state;
  }
  return Object.freeze({create,submit,standings,snapshot,restore,MAX_PLIES,MAX_PLAYERS});
});

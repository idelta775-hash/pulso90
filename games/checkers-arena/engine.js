(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.CheckersEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const N=8, DIR=[[-1,-1],[-1,1],[1,-1],[1,1]];
  const valid=(r,c)=>r>=0&&r<N&&c>=0&&c<N;
  const index=(r,c)=>r*N+c;
  const row=i=>Math.floor(i/N), col=i=>i%N;
  const playable=i=>Number.isInteger(i)&&i>=0&&i<64&&(row(i)+col(i))%2===1;
  const side=p=>Math.sign(p);
  const key=(b,t)=>b.join(',')+'|'+t;
  function create(board,turn=1){
    if(turn!==1&&turn!==-1) throw new Error('Invalid turn');
    const b=board===undefined?Array.from({length:64},(_,i)=>playable(i)?row(i)<3?-1:row(i)>4?1:0:0):board.slice();
    if(b.length!==64||Array.from(b).some((p,i)=>![-2,-1,0,1,2].includes(p)||p!==0&&!playable(i))) throw new Error('Invalid board');
    const state={board:b,turn,ply:0,quiet:0,history:[key(b,turn)],winner:null,reason:null};
    if(!generate(b,turn).length){ state.winner=-turn; state.reason='no-moves'; }
    return state;
  }
  function captures(b,at,p,removed){
    const out=[],r=row(at),c=col(at);
    for(const [dr,dc] of DIR){
      let rr=r+dr,cc=c+dc;
      if(!valid(rr,cc)) continue;
      if(Math.abs(p)===1){
        const enemy=index(rr,cc); rr+=dr;cc+=dc;
        if(valid(rr,cc)&&side(b[enemy])===-side(p)&&!removed.has(enemy)&&!b[index(rr,cc)]) out.push([index(rr,cc),enemy]);
      }else{
        while(valid(rr,cc)&&!b[index(rr,cc)]){rr+=dr;cc+=dc;}
        if(!valid(rr,cc)) continue;
        const enemy=index(rr,cc);
        if(side(b[enemy])!==-side(p)||removed.has(enemy))continue;
        rr+=dr;cc+=dc;
        while(valid(rr,cc)&&!b[index(rr,cc)]){out.push([index(rr,cc),enemy]);rr+=dr;cc+=dc;}
      }
    }
    return out;
  }
  function chains(b,at,p,path,removed,out){
    const jumps=captures(b,at,p,removed);
    if(!jumps.length){
      if(removed.size)out.push({path:path.slice(),captures:[...removed]});
      return;
    }
    for(const [dest,enemy] of jumps){
      b[at]=0;b[dest]=p;removed.add(enemy);path.push(dest);
      chains(b,dest,p,path,removed,out);
      path.pop();removed.delete(enemy);b[dest]=0;b[at]=p;
    }
  }
  function generate(board,turn){
    const b=board.slice(),all=[];
    for(let i=0;i<64;i++)if(side(b[i])===turn)chains(b,i,b[i],[i],new Set(),all);
    if(all.length){
      let max=0;for(const m of all)max=Math.max(max,m.captures.length);
      return all.filter(m=>m.captures.length===max);
    }
    const moves=[];
    for(let i=0;i<64;i++){
      const p=b[i];if(side(p)!==turn)continue;
      for(const [dr,dc] of DIR){
        if(Math.abs(p)===1&&dr!==-turn)continue;
        let r=row(i)+dr,c=col(i)+dc;
        while(valid(r,c)&&!b[index(r,c)]){
          moves.push({path:[i,index(r,c)],captures:[]});
          if(Math.abs(p)===1)break;
          r+=dr;c+=dc;
        }
      }
    }
    return moves;
  }
  function legalMoves(s){return s.winner===null?generate(s.board,s.turn):[];}
  function advance(s,m){
    const b=s.board.slice(),from=m.path[0],to=m.path[m.path.length-1],p=b[from];
    b[from]=0;for(const i of m.captures)b[i]=0;
    const promoted=Math.abs(p)===1&&row(to)===(p>0?0:7);
    b[to]=promoted?p*2:p;
    const turn=-s.turn,quiet=m.captures.length||Math.abs(p)===1?0:s.quiet+1;
    const k=key(b,turn),history=[...s.history,k];
    const next={board:b,turn,ply:s.ply+1,quiet,history,winner:null,reason:null};
    if(!generate(b,turn).length){next.winner=s.turn;next.reason='no-moves';}
    else if(history.filter(x=>x===k).length>=3){next.winner=0;next.reason='repetition';}
    else if(quiet>=80){next.winner=0;next.reason='quiet-limit';}
    return next;
  }
  function apply(s,path){
    if(!Array.isArray(path)||path.length<2||path.some(i=>!playable(i)))throw new Error('Invalid move');
    const m=legalMoves(s).find(m=>m.path.length===path.length&&m.path.every((i,j)=>i===path[j]));
    if(!m)throw new Error('Illegal move');
    return advance(s,m);
  }
  function evaluate(s,player){
    if(s.winner!==null)return s.winner===0?0:s.winner===player?100000-s.ply:-100000+s.ply;
    let sum=0;
    s.board.forEach((p,i)=>{
      if(!p)return;
      const center=(3.5-Math.abs(row(i)-3.5))+(3.5-Math.abs(col(i)-3.5));
      const progress=p>0?7-row(i):row(i);
      sum+=side(p)*(Math.abs(p)===2?320+center*4:100+progress*4+center*2);
    });
    return sum*player;
  }
  function chooseMove(s,depth=3){
    if(!Number.isInteger(depth)||depth<1||depth>4)throw new Error('Invalid depth');
    const player=s.turn,moves=legalMoves(s);
    if(!moves.length)return null;
    let best=moves[0],bestScore=-Infinity,nodes=0;
    const budget=12000;
    function search(pos,left,alpha,beta){
      nodes++;
      if(left===0||pos.winner!==null||nodes>=budget)return evaluate(pos,player);
      const max=pos.turn===player;
      let score=max?-Infinity:Infinity;
      for(const m of legalMoves(pos)){
        const v=search(advance(pos,m),left-1,alpha,beta);
        if(max){score=Math.max(score,v);alpha=Math.max(alpha,score);}
        else{score=Math.min(score,v);beta=Math.min(beta,score);}
        if(beta<=alpha||nodes>=budget)break;
      }
      return score;
    }
    for(const m of moves){
      const score=search(advance(s,m),depth-1,bestScore,Infinity);
      if(score>bestScore){best=m;bestScore=score;}
      if(nodes>=budget)break;
    }
    return best.path.slice();
  }
  return Object.freeze({create,legalMoves,apply,chooseMove,playable});
});

import * as checkersModule from '../checkers-arena/engine.js';
import {Chess} from '../studio/vendor/chess-js/chess.mjs';

const Checkers=checkersModule.default||globalThis.CheckersEngine;
if(!Checkers)throw Error('Checkers engine unavailable');
const MAX_PLIES=512,privateState=new WeakMap();
const coord=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));
const index=s=>(8-Number(s[1]))*8+s.charCodeAt(0)-97;
const validSquare=i=>Number.isInteger(i)&&i>=0&&i<64;
const validPromotion=p=>p===null||['q','r','b','n'].includes(p);
function canonical(command){
 if(!command||typeof command!=='object'||Array.isArray(command)||Object.keys(command).length!==2||
 !Object.hasOwn(command,'path')||!Object.hasOwn(command,'promotion')||!Array.isArray(command.path)||command.path.length<2||command.path.length>13||
 Array.from(command.path).some(i=>!validSquare(i))||!validPromotion(command.promotion))throw Error('Invalid action');
 return {path:command.path.slice(),promotion:command.promotion};
}
const same=(a,b)=>a.promotion===b.promotion&&a.path.length===b.path.length&&a.path.every((v,i)=>v===b.path[i]);
const side=p=>p==='w'?1:-1;
const chessMove=(chess,action)=>chess.move({from:coord(action.path[0]),to:coord(action.path[1]),...(action.promotion?{promotion:action.promotion}:{})});
function chessOutcome(chess){
 if(chess.isCheckmate())return {winner:-side(chess.turn()),reason:'checkmate'};
 if(chess.isStalemate())return {winner:0,reason:'stalemate'};
 if(chess.isInsufficientMaterial())return {winner:0,reason:'insufficient-material'};
 if(chess.isThreefoldRepetition())return {winner:0,reason:'repetition'};
 if(chess.isDrawByFiftyMoves())return {winner:0,reason:'fifty-move'};
 return {winner:null,reason:null};
}
const adapters=Object.freeze({
 checkers:{
  ruleset:'checkers-lab-v1',create:()=>Checkers.create(),clone:raw=>raw,
  turn:raw=>raw.turn,board:raw=>raw.board.map(p=>p?(p>0?'w':'b')+(Math.abs(p)===2?'K':'P'):null),
  outcome:raw=>({winner:raw.winner,reason:raw.reason}),
  legal:raw=>Checkers.legalMoves(raw).map(m=>({path:m.path,promotion:null})),
  apply:(raw,action)=>Checkers.apply(raw,action.path),
  notation:(_raw,commands)=>commands.map(c=>c.path.map(coord).join('-')),
  context:()=>({check:false,fen:null})
 },
 chess:{
  ruleset:'chessjs-1.4.0-standard-lab-v1',create:()=>new Chess(),
  clone:(_raw,commands)=>{const c=new Chess();for(const m of commands)chessMove(c,m);return c;},
  turn:raw=>side(raw.turn()),board:raw=>raw.board().flat().map(p=>p?p.color+p.type.toUpperCase():null),
  outcome:chessOutcome,
  legal:raw=>raw.moves({verbose:true}).map(m=>({path:[index(m.from),index(m.to)],promotion:m.promotion||null})),
  apply:(raw,action)=>{chessMove(raw,action);return raw;},
  notation:raw=>raw.history(),
  context:raw=>({check:raw.isCheck(),fen:raw.fen()})
 }
});
function adapterFor(game){
 if(typeof game!=='string'||!Object.hasOwn(adapters,game))throw Error('Unsupported game');
 return adapters[game];
}
function get(state){const x=privateState.get(state);if(!x)throw Error('Unknown arena state');return x;}
function phase(adapter,raw,count){const o=adapter.outcome(raw);return o.winner!==null?'finished':count>=MAX_PLIES?'limit':'playing';}
function publish(game,raw,commands){
 const a=adapterFor(game),o=a.outcome(raw),p=phase(a,raw,commands.length),ctx=a.context(raw);
 const state=Object.freeze({game,ruleset:a.ruleset,phase:p,revision:commands.length,turn:a.turn(raw),board:Object.freeze(a.board(raw)),
  winner:o.winner,reason:p==='limit'?'lab-limit':o.reason,check:ctx.check,fen:ctx.fen});
 privateState.set(state,{raw,commands});return state;
}
function advance(adapter,raw,command){
 const move=canonical(command);
 if(!adapter.legal(raw).some(m=>same(move,m)))throw Error('Illegal action');
 return {raw:adapter.apply(raw,move),move};
}
function create(game){const a=adapterFor(game);return publish(game,a.create(),[]);}
function legalMoves(state){
 const {raw}=get(state);if(state.phase!=='playing')return [];
 return adapterFor(state.game).legal(raw).map(canonical);
}
function apply(state,command){
 const {raw,commands}=get(state),a=adapterFor(state.game);
 if(state.phase!=='playing')throw Error('Game not playing');
 const cloned=a.clone(raw,commands),next=advance(a,cloned,command);
 return publish(state.game,next.raw,[...commands,next.move]);
}
function history(state){return get(state).commands.map(canonical);}
function notation(state){const {raw,commands}=get(state);return adapterFor(state.game).notation(raw,commands).slice();}
function replay(game,ruleset,commands,{requireTerminal=false}={}){
 const a=adapterFor(game);
 if(ruleset!==a.ruleset||!Array.isArray(commands)||commands.length>MAX_PLIES)throw Error('Invalid replay');
 let raw=a.create();const accepted=[];
 for(const c of commands){
  if(phase(a,raw,accepted.length)!=='playing')throw Error('Replay continues after game end');
  const next=advance(a,raw,c);raw=next.raw;accepted.push(next.move);
 }
 const state=publish(game,raw,accepted);
 if(requireTerminal&&state.phase!=='finished')throw Error('Replay is not a completed game');
 return state;
}
function games(){return Object.keys(adapters).map(id=>({id,ruleset:adapters[id].ruleset}));}
export {create,legalMoves,apply,history,notation,replay,games,MAX_PLIES,coord,index};

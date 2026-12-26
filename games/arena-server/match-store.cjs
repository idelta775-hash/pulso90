'use strict';
const crypto=require('node:crypto');
const E=require('../checkers-arena/engine.js');
const RULESET='checkers-lab-v1',MAX_PLIES=512;
class MatchError extends Error{
 constructor(status,code){super(code);this.status=status;this.code=code;}
}
const fail=(status,code)=>{throw new MatchError(status,code);};
const hash=value=>crypto.createHash('sha256').update(value).digest();
const token=()=>crypto.randomBytes(32).toString('hex');
const validToken=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
function nameOf(value){
 if(typeof value!=='string'||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value))fail(400,'invalid_name');
 const s=value.normalize('NFKC').trim().replace(/\s+/gu,' ');
 if(!s||s.length>32)fail(400,'invalid_name');
 return s;
}
function exact(value,keys){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||keys.some(k=>!Object.hasOwn(value,k)))fail(400,'invalid_fields');
}
class MatchStore{
 #matches=new Map();#invites=new Map();
 constructor({clock=()=>Date.now(),ttlMs=2*60*60*1000,maxMatches=100}={}){
  if(typeof clock!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<1||!Number.isSafeInteger(maxMatches)||maxMatches<1||maxMatches>1000)throw Error('Invalid store config');
  this.clock=clock;this.ttlMs=ttlMs;this.maxMatches=maxMatches;
 }
 #prune(){
  const cutoff=this.clock()-this.ttlMs;
  for(const [id,m] of this.#matches)if(m.updated<=cutoff){this.#matches.delete(id);if(m.invite)this.#invites.delete(m.invite);}
 }
 #get(id){
  this.#prune();const m=this.#matches.get(id);if(!m)fail(404,'match_not_found');return m;
 }
 #seat(m,secret){
  if(!validToken(secret))fail(401,'unauthorized');
  const h=hash(secret);
  if(crypto.timingSafeEqual(m.white.hash,h))return 1;
  if(m.black&&crypto.timingSafeEqual(m.black.hash,h))return -1;
  fail(401,'unauthorized');
 }
 #view(m,seat){
  const s=m.state;
  return {id:m.id,ruleset:RULESET,phase:m.phase,revision:s.ply,seat,white:m.white.name,black:m.black?.name||null,
   board:s.board.slice(),turn:s.turn,winner:m.phase==='finished'?s.winner:null,reason:m.phase==='finished'?s.reason:m.phase==='limit'?'lab-limit':null,
   legalMoves:m.phase==='playing'&&seat===s.turn?E.legalMoves(s).map(x=>x.path.slice()):[]};
 }
 create(input){
  exact(input,['name']);const name=nameOf(input.name);this.#prune();
  if(this.#matches.size>=this.maxMatches)fail(503,'capacity');
  const id=crypto.randomUUID();let invite;
  do{invite=crypto.randomBytes(8).toString('hex');}while(this.#invites.has(invite));
  const secret=token(),m={id,invite,white:{name,hash:hash(secret)},black:null,state:E.create(),phase:'waiting',updated:this.clock(),replay:[],commands:new Map()};
  this.#matches.set(id,m);this.#invites.set(invite,id);
  return {token:secret,invite,match:this.#view(m,1)};
 }
 join(input){
  exact(input,['invite','name']);const name=nameOf(input.name);
  if(typeof input.invite!=='string'||!/^[0-9a-f]{16}$/.test(input.invite))fail(400,'invalid_invite');
  this.#prune();const id=this.#invites.get(input.invite);if(!id)fail(404,'invite_not_found');
  const m=this.#get(id);if(m.phase!=='waiting'||m.black)fail(409,'already_joined');
  if(m.white.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))fail(400,'duplicate_name');
  const secret=token();m.black={name,hash:hash(secret)};m.phase='playing';m.updated=this.clock();this.#invites.delete(m.invite);m.invite=null;
  return {token:secret,match:this.#view(m,-1)};
 }
 get(id,secret){const m=this.#get(id);return this.#view(m,this.#seat(m,secret));}
 move(id,secret,input){
  const m=this.#get(id),seat=this.#seat(m,secret);
  exact(input,['commandId','expectedRevision','path']);
  const {commandId,expectedRevision,path}=input;
  if(typeof commandId!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(commandId)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||
    !Array.isArray(path)||path.length<2||path.length>13||Array.from(path).some(i=>!E.playable(i)))fail(400,'invalid_move');
  const key=seat+':'+commandId,signature=JSON.stringify([expectedRevision,path]),previous=m.commands.get(key);
  if(previous){if(previous.signature!==signature)fail(409,'command_conflict');return {ackRevision:previous.revision,match:this.#view(m,seat)};}
  if(m.phase!=='playing')fail(409,'not_playing');
  if(expectedRevision!==m.state.ply)fail(409,'stale_revision');
  if(m.state.turn!==seat)fail(409,'wrong_turn');
  let next;
  try{next=E.apply(m.state,path);}catch(e){fail(422,'illegal_move');}
  m.state=next;m.replay.push(path.slice());m.updated=this.clock();
  m.commands.set(key,{signature,revision:next.ply});
  if(next.winner!==null)m.phase='finished';else if(next.ply>=MAX_PLIES)m.phase='limit';
  return {ackRevision:next.ply,match:this.#view(m,seat)};
 }
 replay(id,secret){
  const m=this.#get(id);this.#seat(m,secret);if(m.phase!=='finished')fail(409,'not_finished');
  return {id:m.id,ruleset:RULESET,winner:m.state.winner,reason:m.state.reason,replay:m.replay.map(x=>x.slice())};
 }
}
module.exports={MatchStore,MatchError,RULESET,MAX_PLIES};

'use strict';
const crypto=require('node:crypto');
const E=require('../checkers-arena/engine.js');
const RULESET='checkers-lab-v1',MAX_PLIES=512,CHECKPOINT_VERSION=1;
class MatchError extends Error{
 constructor(status,code){super(code);this.status=status;this.code=code;}
}
const fail=(status,code)=>{throw new MatchError(status,code);};
const hash=value=>crypto.createHash('sha256').update(value).digest();
const digest=value=>hash(value).toString('hex');
const token=()=>crypto.randomBytes(32).toString('hex');
const validToken=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
const validCommand=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{8,64}$/.test(value);
const validPath=path=>Array.isArray(path)&&path.length>=2&&path.length<=13&&Array.from(path).every(E.playable);
const validId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
function nameOf(value){
 if(typeof value!=='string'||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value))fail(400,'invalid_name');
 const s=value.normalize('NFKC').trim().replace(/\s+/gu,' ');
 if(!s||s.length>32)fail(400,'invalid_name');
 return s;
}
function hasFields(value,keys){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));}
function exact(value,keys){if(!hasFields(value,keys))fail(400,'invalid_fields');}
function phaseOf(black,state){return !black?'waiting':state.winner!==null?'finished':state.ply>=MAX_PLIES?'limit':'playing';}
function serializeSeat(s){return s?{name:s.name,hash:s.hash.toString('hex')}:null;}
function restoreSeat(s){
 if(!hasFields(s,['name','hash'])||!validToken(s.hash)||nameOf(s.name)!==s.name)throw Error('Invalid persisted seat');
 return {name:s.name,hash:Buffer.from(s.hash,'hex')};
}
function deserialize(m){
 if(!hasFields(m,['id','inviteHash','white','black','updated','journal'])||!validId(m.id)||!Number.isSafeInteger(m.updated)||m.updated<0||!Array.isArray(m.journal)||m.journal.length>MAX_PLIES)throw Error('Invalid persisted match');
 const white=restoreSeat(m.white),black=m.black===null?null:restoreSeat(m.black);
 if(black){
  if(m.inviteHash!==null||white.hash.equals(black.hash)||white.name.toLocaleLowerCase('pt-BR')===black.name.toLocaleLowerCase('pt-BR'))throw Error('Invalid persisted pairing');
 }else if(!validToken(m.inviteHash)||m.journal.length)throw Error('Invalid persisted invitation');
 let state=E.create();const commands=new Map(),journal=[];
 for(const j of m.journal){
  if(!hasFields(j,['commandId','path'])||!validCommand(j.commandId)||!validPath(j.path)||!black||state.winner!==null||state.ply>=MAX_PLIES)throw Error('Invalid persisted move');
  const key=state.turn+':'+j.commandId,signature=JSON.stringify([state.ply,j.path]);
  if(commands.has(key))throw Error('Duplicate persisted command');
  state=E.apply(state,j.path);
  commands.set(key,{signature,revision:state.ply});
  journal.push({commandId:j.commandId,path:j.path.slice()});
 }
 return {id:m.id,inviteHash:m.inviteHash,white,black,updated:m.updated,state,phase:phaseOf(black,state),journal,commands};
}
class MatchStore{
 #matches=new Map();#invites=new Map();#repository;#generation=0;
 constructor({clock=()=>Date.now(),ttlMs=2*60*60*1000,maxMatches=100,repository=null}={}){
  if(typeof clock!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<1||!Number.isSafeInteger(maxMatches)||maxMatches<1||maxMatches>1000)throw Error('Invalid store config');
  this.clock=clock;this.ttlMs=ttlMs;this.maxMatches=maxMatches;this.#repository=repository;
  if(repository){
   const {generation,data}=repository.load();
   if(!Number.isSafeInteger(generation)||generation<0)throw Error('Invalid persisted generation');
   this.#generation=generation;
   if(data!==null){
    if(!hasFields(data,['version','ruleset','matches'])||data.version!==CHECKPOINT_VERSION||data.ruleset!==RULESET||!Array.isArray(data.matches)||data.matches.length>maxMatches)throw Error('Invalid persisted checkpoint');
    for(const item of data.matches){
     const m=deserialize(item);
     if(this.#matches.has(m.id)||m.inviteHash&&this.#invites.has(m.inviteHash))throw Error('Duplicate persisted match or invitation');
     this.#matches.set(m.id,m);if(m.inviteHash)this.#invites.set(m.inviteHash,m.id);
    }
   }else if(generation!==0)throw Error('Missing persisted checkpoint');
  }
 }
 get storageMode(){return this.#repository?'sqlite-lab':'memory';}
 checkStorage(){if(this.#repository){try{this.#repository.assertCurrent(this.#generation);}catch(e){this.#storageError(e);}}return true;}
 #storageError(e){fail(503,e?.name==='StorageConflict'?'storage_conflict':'storage_unavailable');}
 #now(){const now=this.clock();if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid clock');return now;}
 #commit(next){
  const invites=new Map();
  for(const [id,m] of next)if(m.inviteHash)invites.set(m.inviteHash,id);
  if(this.#repository){
   const data={version:CHECKPOINT_VERSION,ruleset:RULESET,matches:[...next.values()].map(m=>({
    id:m.id,inviteHash:m.inviteHash,white:serializeSeat(m.white),black:serializeSeat(m.black),updated:m.updated,journal:m.journal
   }))};
   try{this.#generation=this.#repository.commit(this.#generation,data);}catch(e){this.#storageError(e);}
  }
  this.#matches=next;this.#invites=invites;
 }
 #set(m){const next=new Map(this.#matches);next.set(m.id,m);this.#commit(next);}
 #prune(){
  if(this.#repository){try{this.#repository.assertCurrent(this.#generation);}catch(e){this.#storageError(e);}}
  const cutoff=this.#now()-this.ttlMs,next=new Map(this.#matches);
  for(const [id,m] of next)if(m.updated<=cutoff)next.delete(id);
  if(next.size!==this.#matches.size)this.#commit(next);
 }
 #get(id){this.#prune();const m=this.#matches.get(id);if(!m)fail(404,'match_not_found');return m;}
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
  const id=crypto.randomUUID();let invite,inviteHash;
  do{invite=crypto.randomBytes(8).toString('hex');inviteHash=digest(invite);}while(this.#invites.has(inviteHash));
  const secret=token(),m={id,inviteHash,white:{name,hash:hash(secret)},black:null,state:E.create(),phase:'waiting',updated:this.#now(),journal:[],commands:new Map()};
  this.#set(m);
  return {token:secret,invite,match:this.#view(m,1)};
 }
 join(input){
  exact(input,['invite','name']);const name=nameOf(input.name);
  if(typeof input.invite!=='string'||!/^[0-9a-f]{16}$/.test(input.invite))fail(400,'invalid_invite');
  this.#prune();const id=this.#invites.get(digest(input.invite));if(!id)fail(404,'invite_not_found');
  const m=this.#get(id);if(m.phase!=='waiting'||m.black)fail(409,'already_joined');
  if(m.white.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'))fail(400,'duplicate_name');
  const secret=token(),next={...m,black:{name,hash:hash(secret)},phase:'playing',updated:this.#now(),inviteHash:null};
  this.#set(next);
  return {token:secret,match:this.#view(next,-1)};
 }
 get(id,secret){const m=this.#get(id);return this.#view(m,this.#seat(m,secret));}
 move(id,secret,input){
  const m=this.#get(id),seat=this.#seat(m,secret);
  exact(input,['commandId','expectedRevision','path']);
  const {commandId,expectedRevision,path}=input;
  if(!validCommand(commandId)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!validPath(path))fail(400,'invalid_move');
  const key=seat+':'+commandId,signature=JSON.stringify([expectedRevision,path]),previous=m.commands.get(key);
  if(previous){if(previous.signature!==signature)fail(409,'command_conflict');return {ackRevision:previous.revision,match:this.#view(m,seat)};}
  if(m.phase!=='playing')fail(409,'not_playing');
  if(expectedRevision!==m.state.ply)fail(409,'stale_revision');
  if(m.state.turn!==seat)fail(409,'wrong_turn');
  let state;
  try{state=E.apply(m.state,path);}catch(e){fail(422,'illegal_move');}
  const commands=new Map(m.commands);commands.set(key,{signature,revision:state.ply});
  const next={...m,state,journal:[...m.journal,{commandId,path:path.slice()}],commands,updated:this.#now(),phase:phaseOf(m.black,state)};
  this.#set(next);
  return {ackRevision:state.ply,match:this.#view(next,seat)};
 }
 replay(id,secret){
  const m=this.#get(id);this.#seat(m,secret);if(m.phase!=='finished')fail(409,'not_finished');
  return {id:m.id,ruleset:RULESET,winner:m.state.winner,reason:m.state.reason,replay:m.journal.map(x=>x.path.slice())};
 }
}
module.exports={MatchStore,MatchError,RULESET,MAX_PLIES,CHECKPOINT_VERSION};

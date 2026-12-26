'use strict';
const {DatabaseSync}=require('node:sqlite');
const MAX_BYTES=32*1024*1024;
class StorageConflict extends Error{constructor(){super('Checkpoint generation conflict');this.name='StorageConflict';}}
class SqliteCheckpoint{
 #db;
 constructor(file){
  this.#db=new DatabaseSync(file);
  try{
   this.#db.exec("PRAGMA busy_timeout=2000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;");
   this.#db.exec("CREATE TABLE IF NOT EXISTS arena_checkpoint (id INTEGER PRIMARY KEY CHECK(id=1), generation INTEGER NOT NULL CHECK(generation>=0), payload TEXT); INSERT OR IGNORE INTO arena_checkpoint(id,generation,payload) VALUES(1,0,NULL);");
  }catch(e){this.#db.close();throw e;}
 }
 load(){
  const row=this.#db.prepare('SELECT generation,payload FROM arena_checkpoint WHERE id=1').get();
  if(!row||!Number.isSafeInteger(row.generation)||row.generation<0)throw Error('Invalid checkpoint generation');
  if(row.payload===null){if(row.generation!==0)throw Error('Missing checkpoint');return {generation:0,data:null};}
  if(typeof row.payload!=='string'||Buffer.byteLength(row.payload)>MAX_BYTES)throw Error('Invalid checkpoint payload');
  return {generation:row.generation,data:JSON.parse(row.payload)};
 }
 assertCurrent(generation){
  const row=this.#db.prepare('SELECT generation FROM arena_checkpoint WHERE id=1').get();
  if(!row||row.generation!==generation)throw new StorageConflict();
 }
 commit(generation,data){
  if(!Number.isSafeInteger(generation)||generation<0||generation>=Number.MAX_SAFE_INTEGER)throw Error('Invalid generation');
  const payload=JSON.stringify(data);
  if(typeof payload!=='string'||Buffer.byteLength(payload)>MAX_BYTES)throw Error('Checkpoint capacity');
  const result=this.#db.prepare('UPDATE arena_checkpoint SET generation=generation+1, payload=? WHERE id=1 AND generation=?').run(payload,generation);
  if(result.changes!==1)throw new StorageConflict();
  return generation+1;
 }
 close(){this.#db.close();}
}
module.exports={SqliteCheckpoint,StorageConflict};

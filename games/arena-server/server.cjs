'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {MatchStore,MatchError}=require('./match-store.cjs');
const STATIC=new Map([
 ['/',['index.html','text/html; charset=utf-8']],
 ['/client.js',['client.js','text/javascript; charset=utf-8']],
 ['/room.css',['room.css','text/css; charset=utf-8']]
]);
const MAX_BODY=4096;
function json(res,status,value){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));
}
function readJSON(req){
 const type=req.headers['content-type']||'';
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type)){req.resume();return Promise.reject(new MatchError(415,'json_required'));}
 if(Number(req.headers['content-length']||0)>MAX_BODY){req.resume();return Promise.reject(new MatchError(413,'body_too_large'));}
 return new Promise((resolve,reject)=>{
  let chunks=[],size=0,done=false;
  req.on('data',chunk=>{
   if(done)return;size+=chunk.length;
   if(size>MAX_BODY){done=true;chunks=[];reject(new MatchError(413,'body_too_large'));return;}
   chunks.push(chunk);
  });
  req.on('end',()=>{if(done)return;done=true;try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch(e){reject(new MatchError(400,'invalid_json'));}});
  req.on('error',()=>{if(!done){done=true;reject(new MatchError(400,'request_error'));}});
  req.on('aborted',()=>{if(!done){done=true;reject(new MatchError(400,'request_aborted'));}});
 });
}
function bearer(req){
 const value=req.headers.authorization||'',m=/^Bearer ([0-9a-f]{64})$/.exec(value);
 if(!m)throw new MatchError(401,'unauthorized');return m[1];
}
function createArenaServer({store=new MatchStore()}={}){
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const address=server.address(),host='127.0.0.1:'+address.port;
  try{
   if(req.headers.host!==host)throw new MatchError(403,'invalid_host');
   if(req.headers.origin&&req.headers.origin!=='http://'+host)throw new MatchError(403,'invalid_origin');
   const url=req.url,method=req.method;
   if(method==='GET'&&STATIC.has(url)){
    const [file,type]=STATIC.get(url);
    const data=fs.readFileSync(path.join(__dirname,file));res.writeHead(200,{'Content-Type':type});res.end(data);return;
   }
   if(method==='GET'&&url==='/health'){store.checkStorage();json(res,200,{ok:true,mode:'local-lab',storage:store.storageMode});return;}
   if(method==='POST'&&url==='/api/matches'){json(res,201,store.create(await readJSON(req)));return;}
   if(method==='POST'&&url==='/api/matches/join'){json(res,200,store.join(await readJSON(req)));return;}
   const route=/^\/api\/matches\/([0-9a-f-]{36})(?:\/(moves|replay))?$/.exec(url);
   if(route){
    const [,id,action]=route;
    if(method==='GET'&&!action){json(res,200,store.get(id,bearer(req)));return;}
    if(method==='GET'&&action==='replay'){json(res,200,store.replay(id,bearer(req)));return;}
    if(method==='POST'&&action==='moves'){const secret=bearer(req);json(res,200,store.move(id,secret,await readJSON(req)));return;}
    throw new MatchError(405,'method_not_allowed');
   }
   throw new MatchError(404,'not_found');
  }catch(e){
   if(res.destroyed||res.writableEnded)return;
   if(e instanceof MatchError){req.resume();json(res,e.status,{error:e.code});}
   else{console.error('Arena internal error:',e.name);req.resume();json(res,500,{error:'internal_error'});}
  }
 });
 server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=3000;server.maxHeadersCount=50;
 return server;
}
if(require.main===module){
 const port=Number(process.env.ARENA_PORT||8787);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('ARENA_PORT must be 1024-65535');
 const file=process.env.ARENA_DB;
 if(file&&!path.isAbsolute(file))throw Error('ARENA_DB must be an absolute path');
 const repository=file?new (require('./persistence.cjs').SqliteCheckpoint)(file):null;
 let store;
 try{store=new MatchStore({repository});}catch(e){if(repository)repository.close();throw Error('Arena checkpoint refused; preserve database and inspect validation', {cause:e});}
 const server=createArenaServer({store});
 let repositoryClosed=false;
 function closeRepository(){if(repository&&!repositoryClosed){repositoryClosed=true;repository.close();}}
 server.on('close',closeRepository);
 server.on('error',e=>{console.error('Arena startup error:',e.code||e.name);closeRepository();process.exitCode=1;});
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close());
 server.listen(port,'127.0.0.1',()=>console.log('PULSO90 Arena LAB: http://127.0.0.1:'+port+'/ (local only, '+store.storageMode+')'));
}
module.exports={createArenaServer};

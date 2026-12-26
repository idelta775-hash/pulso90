'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const routes=new Map();
function add(url,file,type){routes.set(url,Object.freeze({file:path.join(root,file),type}));}
const html='text/html; charset=utf-8',js='text/javascript; charset=utf-8',css='text/css; charset=utf-8';
add('/games/studio/','studio/index.html',html);
add('/games/chess-arena/','chess-arena/index.html',html);
add('/games/chess-arena/game.mjs','chess-arena/game.mjs',js);
add('/games/chess-arena/style.css','chess-arena/style.css',css);
add('/games/game-core/arena-core.mjs','game-core/arena-core.mjs',js);
add('/games/studio/vendor/chess-js/chess.mjs','studio/vendor/chess-js/chess.mjs',js);
add('/games/studio/vendor/chess-js/chess.js.map','studio/vendor/chess-js/chess.js.map','application/json');
add('/games/studio/vendor/chess-js/LICENSE','studio/vendor/chess-js/LICENSE','text/plain; charset=utf-8');
add('/games/checkers-arena/','checkers-arena/index.html',html);
add('/games/checkers-arena/engine.js','checkers-arena/engine.js',js);
add('/games/checkers-arena/game.js','checkers-arena/game.js',js);
add('/games/pool-arena/','pool-arena/index.html',html);
add('/games/pool-arena/engine.js','pool-arena/engine.js',js);
add('/games/pool-arena/pool.js','pool-arena/pool.js',js);
add('/games/tournament-core/','tournament-core/index.html',html);
add('/games/tournament-core/core.js','tournament-core/core.js',js);
add('/games/tournament-core/app.js','tournament-core/app.js',js);
add('/icon.svg','../icon.svg','image/svg+xml');
function createStudioDemoServer(){
 const server=http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  if(req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(403);return res.end();}
  if(req.method!=='GET'){res.writeHead(405);return res.end();}
  if(req.url==='/'||req.url==='/games/'){res.writeHead(302,{Location:'/games/studio/'});return res.end();}
  const item=routes.get(req.url);if(!item){res.writeHead(404);return res.end();}
  try{const data=fs.readFileSync(item.file);res.writeHead(200,{'Content-Type':item.type});res.end(data);}catch(e){res.writeHead(500);res.end('LAB file unavailable');}
 });
 return server;
}
if(require.main===module){
 const port=Number(process.env.STUDIO_PORT||8790);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
 createStudioDemoServer().listen(port,'127.0.0.1',()=>console.log('PULSO90 Games Studio LAB: http://127.0.0.1:'+port+'/games/studio/'));
}
module.exports={createStudioDemoServer,routes};

const CACHE="pulso90-shell-v13-pool-arena";
const CORE=["./","sportsbook.html","sportsbook.js","account.html","account.js","wallet.html","wallet.js","responsible.html","media-kit.html","games/","games/app.js","games/pool-arena/","games/pool-arena/engine.js","games/pool-arena/pool.js","games/providers.html","games/fairness.html","games/certification.html","catalog/","providers/","insights.html","site.webmanifest","icon.svg","assets/pulso-refined-v1.css","assets/sportsbook-refined-v1.css","assets/visual/hero-community.webp","assets/visual/esportes.webp","assets/visual/ao-vivo.webp","assets/visual/cassino.webp","assets/visual/games.webp","assets/visual/favoritos.webp","assets/visual/em-alta.webp","assets/visual/originais.webp","assets/visual/pulso-club.webp","assets/visual/convide-amigos.webp","assets/visual/suporte.webp","assets/visual/seguranca.webp","assets/visual/ranking.webp","assets/visual/torneios.webp","assets/visual/comunidade.webp","assets/visual/estatisticas.webp","assets/visual/missoes.webp","assets/games/fortune-tiger.webp","assets/games/aviator.webp","assets/games/fortune-rabbit.webp","assets/games/fortune-dragon.webp","assets/games/gates-olympus.webp","assets/games/crazy-time.webp","assets/games/football-studio.webp"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE).catch(()=>{})));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.pathname.startsWith("/api/"))return;
  if(/\/(runtime-config|release|spa-status|partners)\.json$/.test(u.pathname)||u.pathname.includes("/data/")){e.respondWith(fetch(e.request,{cache:"no-store"}));return}
  if(e.request.mode==="navigate"){
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("./"))));
    return;
  }
  if(u.origin===location.origin){
    e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r})));
  }
});
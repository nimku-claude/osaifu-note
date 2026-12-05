/* おさいふノート：オフラインで開くための仕組み */
const CORE='osaifu-core-v2',FONT='osaifu-fonts-v1';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./xlsx.full.min.js','./kuromoji.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'no-cache'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CORE&&k!==FONT).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin===location.origin){
    if(url.pathname.includes('/dict/'))return; // 辞書はアプリ側で保存する
    const nav=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('index.html'),key=nav?'./index.html':req;
    e.respondWith(caches.open(CORE).then(async c=>{
      const net=fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(key,r.clone());return r}).catch(()=>null);
      if(nav){const r=await timeout(net,3000);if(r)return r;const hit=await c.match(key,{ignoreSearch:true});if(hit){e.waitUntil(net);return hit}return (await net)||new Response('オフラインです',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
      const hit=await c.match(key,{ignoreSearch:true});
      if(hit){e.waitUntil(net);return hit}
      return (await net)||new Response('',{status:503});
    }));
  }else if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONT).then(async c=>{
      const hit=await c.match(req);
      const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}).catch(()=>null);
      if(hit){e.waitUntil(net);return hit}
      return (await net)||new Response('',{status:503});
    }));
  }
});

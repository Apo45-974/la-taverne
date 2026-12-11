const CACHE='la-taverne-pwa-v9';
const scope=self.registration.scope;
const files=['index.html','pex.html','classes.html','raids.html','celestia.html','planning.html','logo-calendrier.webp','logo-celestia.webp','pwa.js','manifest.webmanifest','logo-taverne.webp','logo-taverne-32.png','logo-taverne-180.png','logo-taverne-192.png','logo-taverne-512.png'].map(p=>new URL(p,scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(files.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('la-taverne-pwa-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(u.origin===location.origin&&u.href.startsWith(scope)){
  if(r.mode==='navigate'||files.includes(u.href)){
   e.respondWith((async()=>{const c=await caches.open(CACHE);let key=u.pathname===new URL(scope).pathname?files[0]:u.origin+u.pathname;
    try{const response=await fetch(r);if(response.ok&&files.includes(key))await c.put(key,response.clone());return response}
    catch(err){return await c.match(key)||new Response('Page indisponible hors connexion.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
   })());return;
  }
 }
 if(r.destination==='image'&&(u.hostname==='wow.zamimg.com'||u.hostname==='cdn.simpleicons.org')){
  e.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(r);if(cached)return cached;const response=await fetch(r);if(response.ok||response.type==='opaque'){try{await c.put(r,response.clone())}catch{}}return response})());
 }
});
// La fiecare versiune nouă schimbă numărul de aici și din app.js (Versiunea, la finalul Setărilor).
const C='bani-v4',FILES=['./','index.html','app.css','core.js','app.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bani-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Totul vine din cache, deci merge și fără internet.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(hit=>hit||fetch(e.request)));
});

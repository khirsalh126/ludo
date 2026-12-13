const C='ludo-v14',K=u=>u.mode==='navigate'?'/':u;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/css/style.css','/js/app.js','/css/glass.css','/js/enhance.js','/js/voice2.js','/js/dice3d.js','/manifest.json','/icons/icon-192.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
e.respondWith(fetch(q).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(K(q),cp));return r}).catch(()=>caches.match(K(q))))});

// Network-only: live quiz/auth never uses stale cached data.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||u.origin!==self.location.origin||!['/','/index.html','/multi.html','/single.html','/solo.html','/team.html'].includes(u.pathname))return;
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="nb"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Espen Quiz 2027</title><body style="background:#163d32;color:#fff9e7;font:20px system-ui;padding:32px"><h1>Espen Quiz 2027</h1><p>Spillet trenger nettforbindelse for å synkronisere spillerne.</p><p>Prøv igjen når du er på nett.</p><button onclick="location.reload()">Prøv igjen</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8'},status:503})));
});

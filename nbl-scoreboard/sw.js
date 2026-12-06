const CACHE='nbl-scoreboard-v1';
const FILES=['./', 'index.html', 'style.css', 'teams.js', 'app.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'logos/nbl_badge.png', 'logos/bulls.jpg', 'logos/cavaliers.jpg', 'logos/celtics.jpg', 'logos/heat.jpg', 'logos/knicks.jpg', 'logos/lakers.jpg', 'logos/liberty.jpg', 'logos/mariners.jpg', 'logos/nuggets.jpg', 'logos/raptors.jpg', 'logos/sixers.jpg', 'logos/spurs.jpg', 'logos/suns.jpg', 'logos/thunder.jpg', 'logos/timberwolves.jpg', 'logos/warriors.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});

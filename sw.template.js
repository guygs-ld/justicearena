/* Service worker de Justice Arena : jeu disponible hors ligne et démarrage instantané.
   La version est remplacée à chaque build pour que les joueurs reçoivent les mises à jour. */
const CACHE = 'justice-arena-__VERSION__';
const CORE = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon.png'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('justice-arena-') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method!=='GET') return;
  const url = new URL(req.url);
  /* Numéro de version : toujours demandé au site, jamais mis en cache */
  if(url.origin===location.origin && url.pathname.endsWith('/version.json')) return;
  /* Page : réseau d'abord (mises à jour), cache si hors ligne */
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(r=>{ const cp = r.clone(); caches.open(CACHE).then(c=>c.put('./index.html', cp)); return r; }).catch(()=>caches.match('./index.html')));
    return;
  }
  /* Fichiers du jeu et polices : cache d'abord, mis à jour en arrière-plan */
  if(url.origin===location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.match(req).then(hit=>{
      const net = fetch(req).then(r=>{ if(r && (r.ok || r.type==='opaque')){ const cp = r.clone(); caches.open(CACHE).then(c=>c.put(req, cp)); } return r; }).catch(()=>hit);
      return hit || net;
    }));
  }
});

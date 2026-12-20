// 義大利旅遊書：離線快取。改這個版本號會讓所有人下次開啟時重新抓檔案。
const CACHE = 'italy-book-v1';
const CORE = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png']; // 網頁本身由頁面自己加入快取，所以檔名叫什麼都可以

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 試算表、YouTube、地圖等外部網址不攔截
  if (req.mode === 'navigate') {
    // 頁面：有網路就拿最新版並更新快取，沒網路就用上次的
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  // 圖示等靜態檔：先用快取，背景更新
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res.ok) caches.open(CACHE).then(c => c.put(req, res.clone())); return res; }).catch(() => hit);
    return hit || net;
  }));
});

/* يعمل التطبيق دون إنترنت: المصحف والأذكار والمواقيت محفوظة في الهاتف */
const CACHE = 'masjid-public-v18';
const CORE = ['./', 'index.html', 'css/style.css', 'js/common.js', 'js/public.js', 'js/account.js', 'js/outbox.js', 'js/live.js', 'js/deen.js', 'js/contests.js', 'js/ramadan.js', 'js/tools.js', 'js/extra.js', 'js/layout.js', 'quran/hizb.js', 'quran/quran.json',
  'fonts/amiri-quran.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'manifest.webmanifest', 'config.js', 'mosques.js', 'quran/quran.js'];
const CDN = ['cdn.islamic.network', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'masjid-audio').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.pathname.includes('/api/') || /\/live\.(mp3|aac)$/.test(url.pathname)) return;
  if (CDN.includes(url.hostname)) {   // التلاوات والخطوط: تُحفظ بعد أول استماع
    e.respondWith(caches.open('masjid-audio').then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok && !r.headers.get('content-range')) c.put(e.request, r.clone()); return r;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (er) { d = { title: 'مسجد', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'مسجد', { body: d.body || '', tag: d.tag, renotify: true, requireInteraction: !!d.adhan, dir: 'rtl', lang: 'ar',
    icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', vibrate: d.adhan ? [600, 250, 600, 250, 600, 250, 600] : [200], data: { url: './' + (d.url || '').replace(/^\//, '') } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});

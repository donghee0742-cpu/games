// 한 번 받은 게임을 폰에 넣어 두고, 인터넷이 없어도 열리게 한다. 넣어 둔 것을 먼저 보여 주고 새 판은 뒤에서 받는다. 그래서 새 판은 그다음에 열 때 나온다
const BOX = 'little-arcade', ALL = ['./', 'taeyeop.html', 'bungeoppang.html', 'isatjim.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'].map(f => new URL(f, self.registration.scope).href);
const mark = r => r.headers.get('etag') || r.headers.get('last-modified') || '';
async function renew(box, url, had) { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok && !r.redirected && !(had && mark(r) && mark(had) === mark(r))) await box.put(url, r.clone()); return r; }
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(b => renew(b, ALL[0])).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'all') e.waitUntil(caches.open(BOX).then(async b => { for (const u of ALL) if (!await b.match(u)) await renew(b, u).catch(() => {}); })); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url); u.search = u.hash = ''; const url = u.href.replace(/\/index\.html$/, '/'); if (!ALL.includes(url)) return;
  e.respondWith(caches.open(BOX).then(async b => { const had = await b.match(url), now = renew(b, url, had); if (!had) return now; e.waitUntil(now.catch(() => {})); return had; }));
});

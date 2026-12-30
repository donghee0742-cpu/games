// 한 번 받은 게임을 폰에 넣어 두고, 인터넷이 없어도 열리게 한다
// 열 때마다 새 판이 있는지 먼저 묻는다. 안 바뀌었으면 넣어 둔 것을 연다. 인터넷이 없거나 2.5초 안에 대답이 없을 때도 넣어 둔 것을 연다
const BOX = 'little-arcade', SLOW = 2500, here = f => new URL(f, self.registration.scope).href, HUB = here('./'), SWAP = here('swap'), ASKS = here('asks');
const ALL = ['./', 'taeyeop.html', 'bungeoppang.html', 'isatjim.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'].map(here), clean = s => { const u = new URL(s); u.search = u.hash = ''; return u.href.replace(/\/index\.html$/, '/'); };
const mark = r => r.headers.get('etag') || r.headers.get('last-modified') || '', good = r => r.ok && !r.redirected;
// 새 판이면 그 응답을, 안 바뀌었으면 null을 준다
async function ask(url, had) { const tag = had && had.headers.get('etag'), r = await fetch(url, tag ? { cache: 'no-store', headers: { 'If-None-Match': tag } } : { cache: 'no-cache' }); return r.status === 304 || had && good(r) && mark(r) && mark(r) === mark(had) ? null : r; }
async function fill(box, url) { const r = await ask(url); if (good(r)) await box.put(url, r); }
self.addEventListener('install', e => e.waitUntil(caches.open(BOX).then(async b => {
  if (await b.match(HUB) && !await b.match(ASKS)) await b.put(SWAP, new Response('1')); // 새 판을 묻지 않던 옛 일꾼이 있던 폰. 지금 보고 있는 고르는 화면이 옛것이다
  await b.put(ASKS, new Response('1')); await fill(b, HUB).catch(() => {}); await self.skipWaiting();
})));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim().then(async () => {
  const b = await caches.open(BOX); if (!await b.delete(SWAP)) return;
  for (const c of await self.clients.matchAll({ type: 'window' })) if (clean(c.url) === HUB && c.navigate) c.navigate(c.url).catch(() => {}); // 고르는 화면만 새로 연다. 게임 중인 창은 건드리지 않는다. 기다리면 안 된다: 새로 여는 일은 이 일이 끝나야 시작된다
})));
self.addEventListener('message', e => { if (e.data === 'all') e.waitUntil(caches.open(BOX).then(async b => { for (const u of ALL) if (!await b.match(u)) await fill(b, u).catch(() => {}); })); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const url = clean(e.request.url); if (!ALL.includes(url)) return;
  let done; e.waitUntil(new Promise(d => { done = d; })); // 넣어 둔 것을 먼저 내준 뒤에도 새 판을 마저 받는다
  const box = caches.open(BOX), had = box.then(b => b.match(url));
  const net = (async () => { const h = await had, r = await ask(url, h); if (r && good(r)) { const copy = r.clone(); box.then(b => b.put(url, copy)).then(done, done); return r; } done(); return h ? null : r; })(); net.catch(done);
  e.respondWith((async () => { const h = await had; if (!h) return net; return await Promise.race([net.catch(() => null), new Promise(d => setTimeout(d, SLOW))]) || h; })());
});

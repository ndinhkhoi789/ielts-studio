/* Học không cần mạng: lấy bản mới khi có mạng, dùng bản đã lưu khi mất mạng. */
const CACHE = 'ielts-studio';
const SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/store.js', 'js/voice.js', 'js/ai.js', 'js/sheet.js', 'js/vocab.js', 'js/words.js', 'js/sync.js', 'js/account.js', 'js/oral.js', 'js/daily.js', 'js/road.js', 'js/errs.js', 'js/para.js', 'js/app.js', 'data/vocab.js', 'data/core.js', 'data/para.js', 'data/firebase.js', 'data/ref.js', 'data/rubric.js', 'data/task1.js', 'data/outline.js', 'data/task2.js', 'data/task2more.js', 'data/speaking.js', 'data/speakingmore.js'];
const IMGS = Array.from({ length: 83 }, (_, i) => `img/T1-${String(i + 1).padStart(2, '0')}.jpg`);

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => {
  e.waitUntil(clients.claim());
  // ảnh biểu đồ (khoảng 3 MB) tải dần phía sau
  caches.open(CACHE).then(async c => { for (const u of IMGS) if (!await c.match(u)) await c.add(u).catch(() => {}); });
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const own = u.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')); // không đụng vào dữ liệu Firestore
  if (!own && !font) return;
  const cached = () => caches.match(e.request, { ignoreSearch: own });
  const net = () => fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; });
  // ảnh và phông không đổi: lấy bản lưu trước
  e.respondWith(font || /\/img\//.test(u.pathname) ? cached().then(r => r || net()) : net().catch(() => cached().then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

// sw.js: сайт відкривається і без інтернету.
//
// Свої файли беремо з мережі, щоб оновлення приходили одразу, а якщо вона мовчить
// три секунди, з копії на пристрої. Фото кроків не змінюються, тому їх досить завантажити раз.
// Запити до бази сюди не потрапляють: роботу учня зберігає js/store.js.

const FILES = 'maisternia-files', PHOTOS = 'maisternia-photos';
const WAIT = 3000;               // скільки чекати мережу, мс
const MAX_PHOTOS = 150;

let slowUntil = 0;               // мережа щойно мовчала: наступні файли одразу беремо з копії

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Сторінка після запуску надсилає список усього, що завантажила: зберігаємо це на випадок без інтернету
self.addEventListener('message', (e) => {
  if (Array.isArray(e.data?.keep)) e.waitUntil(caches.open(FILES).then((cache) => cache.addAll(e.data.keep)).catch(() => {}));
});

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.origin === self.location.origin) e.respondWith(fresh(request, e));
  else if (url.pathname.includes('/object/public/ws-photos/')) e.respondWith(photo(request));
});

async function fresh(request, event) {
  const cache = await caches.open(FILES), page = request.mode === 'navigate';
  const saved = await cache.match(request, { ignoreSearch: page });

  // no-cache: перепитати в GitHub, чи файл не змінився, а не брати копію десятихвилинної давності
  const network = fetch(page ? request.url : request, { cache: 'no-cache' }).then((response) => {
    if (response.ok) event.waitUntil(cache.put(request, response.clone()));
    return response;
  });
  if (!saved) return network;
  if (Date.now() < slowUntil) { network.catch(() => {}); return saved; }

  const late = new Promise((resolve) => setTimeout(resolve, WAIT, null));
  const answer = await Promise.race([network, late]).catch(() => null);
  if (answer) return answer;
  slowUntil = Date.now() + 30000;
  network.catch(() => {});
  return saved;
}

async function photo(request) {
  const cache = await caches.open(PHOTOS), saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request.url, { mode: 'cors' });
  if (response.ok) {
    await cache.put(request.url, response.clone());
    const all = await cache.keys();
    for (const old of all.slice(0, Math.max(0, all.length - MAX_PHOTOS))) await cache.delete(old);
  }
  return response;
}

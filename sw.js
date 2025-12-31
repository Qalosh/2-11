const CACHE_NAME = 'coffee-v1';
const DYNAMIC_CACHE = 'coffee-dynamic-v1';
const FILES_TO_CACHE = [
    '/', 
    '/index.html', 
    '/style.css', 
    '/app.js', 
    '/coffee.jpg', 
    '/manifest.json',
    '/offline.html'
];

// 1. Install - кешування статики
self.addEventListener('install', event => {
    console.log('SW: install');
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('Кешуємо файли');
            return cache.addAll(FILES_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// 2. Activate - очистка старого кешу
self.addEventListener('activate', event => {
    console.log('SW: activate');
    event.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(key => key !== CACHE_NAME && key !== DYNAMIC_CACHE)
                .map(key => caches.delete(key))
        ))
    );
    self.clients.claim();
});

// 3. Fetch - перехоплення запитів
self.addEventListener('fetch', event => {
    // Стратегія для API: Network First (спочатку мережа, потім кеш)
    if (event.request.url.includes('/api/')) {
        event.respondWith(
            fetch(event.request).then(res => {
                const clone = res.clone();
                caches.open(DYNAMIC_CACHE).then(cache => cache.put(event.request, clone));
                return res;
            }).catch(() => caches.match(event.request))
        );
        return;
    }

    // Стратегія для статики: Cache First (спочатку кеш, потім мережа)
    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;

            return fetch(event.request).then(networkResponse => {
                // Якщо вдалося завантажити - додаємо в кеш (для нових картинок і т.д.)
                if (networkResponse && networkResponse.status === 200) {
                    const clone = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                }
                return networkResponse;
            }).catch(() => {
                // Якщо офлайн і просимо HTML - віддаємо offline.html
                if (event.request.headers.get('accept').includes('text/html')) {
                    return caches.match('/offline.html');
                }
                return new Response('Офлайн, ресурс не доступний', { headers: {'Content-Type': 'text/plain'} });
            });
        })
    );
});

// 4. Обробка повідомлень (для skipWaiting)
self.addEventListener('message', event => {
    if (event.data && event.data.action === 'skipWaiting') {
        self.skipWaiting();
    }
});

// 5. Background Sync (відправка замовлень при появі інтернету)
self.addEventListener('sync', event => {
    if (event.tag === 'send-order') {
        event.waitUntil(
            // Тут мав би бути реальний POST запит на сервер
            // Ми імітуємо його через Promise, оскільки бекенду немає
            new Promise((resolve) => {
                console.log('Sync: Відправка замовлення на сервер...');
                setTimeout(resolve, 1000);
            })
            .then(() => self.clients.matchAll())
            .then(clients => {
                clients.forEach(client => client.postMessage('Замовлення синхронізовано та відправлено!'));
            })
            .catch(err => console.log('Помилка sync:', err))
        );
    }
});
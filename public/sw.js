/* BatiXpert PWA — cache léger (shell / icônes / splash). API en réseau. */
const CACHE = 'batixpert-static-v4';
const PRECACHE = [
    '/manifest.json',
    '/favicon.ico',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/icon-192-maskable.png',
    '/icons/icon-512-maskable.png',
    '/icons/apple-touch-icon.png',
    '/icons/splash-still.jpg',
    '/icons/splash-bg-chantier.jpg',
    '/icons/batixpert-app-open.mp4',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => cache.addAll(PRECACHE))
            .then(() => self.skipWaiting())
            .catch(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // API / Vite HMR / build hashed : réseau (pas de cache SW)
    if (
        url.pathname.startsWith('/api/') ||
        url.pathname.startsWith('/build/') ||
        url.pathname.startsWith('/@') ||
        url.pathname.startsWith('/resources/')
    ) {
        return;
    }

    // sw.js : toujours réseau pour forcer les mises à jour
    if (url.pathname === '/sw.js') {
        event.respondWith(fetch(req));
        return;
    }

    // Assets PWA pré-cachés : cache puis réseau
    if (
        url.pathname.startsWith('/icons/') ||
        url.pathname === '/manifest.json' ||
        url.pathname === '/favicon.ico'
    ) {
        event.respondWith(
            caches.match(req).then((cached) => {
                const fetchPromise = fetch(req)
                    .then((res) => {
                        if (res && res.ok) {
                            const clone = res.clone();
                            caches.open(CACHE).then((c) => c.put(req, clone));
                        }
                        return res;
                    })
                    .catch(() => cached);
                return cached || fetchPromise;
            }),
        );
        return;
    }

    // Navigation SPA : réseau, repli éventuel cache document
    if (req.mode === 'navigate') {
        event.respondWith(
            fetch(req).catch(() => caches.match('/app/') || caches.match('/app') || caches.match(req)),
        );
    }
});

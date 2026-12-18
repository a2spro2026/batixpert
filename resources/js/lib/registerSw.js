/** Enregistre le service worker PWA (HTTPS ou localhost) et force la prise en compte. */
export function registerServiceWorker() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        return;
    }

    const secure =
        window.isSecureContext ||
        location.hostname === 'localhost' ||
        location.hostname === '127.0.0.1';

    if (!secure) return;

    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js', { scope: '/' })
            .then((reg) => {
                try {
                    reg.update();
                } catch {
                    /* ignore */
                }
                if (reg.waiting) {
                    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }
            })
            .catch(() => {
                /* silencieux : PWA optionnelle */
            });
    });
}

/** Portail d’entrée PWA : splash / sortie / bienvenue (sessionStorage). */
export const SPLASH_KEY = 'bx_splash_done';
export const EXIT_KEY = 'bx_app_exited';
export const WELCOME_KEY = 'bx_welcome_shown';

export function readGateFlag(key) {
    try {
        return sessionStorage.getItem(key) === '1';
    } catch {
        return false;
    }
}

export function writeGateFlag(key, on) {
    try {
        if (on) sessionStorage.setItem(key, '1');
        else sessionStorage.removeItem(key);
    } catch {
        /* ignore */
    }
}

/**
 * Tentative de fermeture native (à appeler de préférence synchrone au clic).
 * Jamais de about:blank — ça laisse un écran noir avec barre navigateur.
 */
export function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
}

/**
 * Ferme l’app (Fermer / Se déconnecter).
 * @param {{ deferFallbackMs?: number }} [opts]
 */
export function exitAppCompletely(opts = {}) {
    const deferFallbackMs = opts.deferFallbackMs ?? 450;

    writeGateFlag(SPLASH_KEY, true);
    writeGateFlag(EXIT_KEY, true);
    writeGateFlag(WELCOME_KEY, false);

    tryNativeClose();

    // Si le système refuse la fermeture : retour splash (pas about:blank).
    window.setTimeout(() => {
        try {
            if (document.visibilityState === 'hidden') return;
        } catch {
            /* ignore */
        }
        writeGateFlag(EXIT_KEY, false);
        writeGateFlag(SPLASH_KEY, false);
        writeGateFlag(WELCOME_KEY, false);
        try {
            const path = window.location.pathname || '';
            if (!path.endsWith('/app') && !path.endsWith('/app/')) {
                window.location.replace('/app/');
            } else {
                window.location.reload();
            }
        } catch {
            /* ignore */
        }
    }, deferFallbackMs);
}

/** Après déconnexion soft : réaffiche le splash (sans quitter). */
export function returnToAppSplash() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    window.location.assign('/app/');
}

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

/** Fermeture native — synchrone au clic. */
export function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
}

/**
 * Déconnexion / sortie depuis l’ERP.
 * Marque l’exit puis revient sur /app pour retenter window.close()
 * (comportement qui fermait l’icône avant — sans about:blank ni message).
 */
export function exitAppCompletely() {
    writeGateFlag(SPLASH_KEY, true);
    writeGateFlag(EXIT_KEY, true);
    writeGateFlag(WELCOME_KEY, false);
    tryNativeClose();
    try {
        const path = window.location.pathname || '';
        if (path !== '/app' && path !== '/app/') {
            window.location.replace('/app/');
        } else {
            // Déjà sur /app : forcer un reload pour monter l’écran d’exit + close
            window.location.reload();
        }
    } catch {
        /* ignore */
    }
}

/** Après déconnexion soft : réaffiche le splash (sans quitter). */
export function returnToAppSplash() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    window.location.assign('/app/');
}

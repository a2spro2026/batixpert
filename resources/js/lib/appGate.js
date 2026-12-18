/** Portail d’entrée PWA : splash / sortie / bienvenue (sessionStorage). */
export const SPLASH_KEY = 'bx_splash_done';
export const EXIT_KEY = 'bx_app_exited';
export const WELCOME_KEY = 'bx_welcome_shown';
export const EXIT_EVENT = 'bx-app-exit';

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

export function isStandalonePwa() {
    try {
        return (
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true
        );
    } catch {
        return false;
    }
}

/**
 * Fermeture native uniquement — synchrone au clic.
 * Pas d’intent Android, pas de about:blank, pas de open('' ,'_self')
 * (ces hacks laissaient un écran vide sans bureau).
 */
export function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
}

/** Alias : même chose (fermeture pure). */
export function leaveAppNow() {
    tryNativeClose();
}

/**
 * Après Se déconnecter : purge + événement.
 * Pas d’écran noir bloquant — AppSplash décide (close ou splash).
 */
export function exitAppCompletely() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    tryNativeClose();
    try {
        window.dispatchEvent(new Event(EXIT_EVENT));
    } catch {
        /* ignore */
    }
}

export function clearAuthSessionLocal() {
    try {
        sessionStorage.removeItem('batixpert_token');
        sessionStorage.removeItem('batixpert_user');
        sessionStorage.removeItem('batixpert_statut');
    } catch {
        /* ignore */
    }
}

export function returnToAppSplash() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    window.location.assign('/app/');
}

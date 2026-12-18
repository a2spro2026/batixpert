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

/**
 * Fermeture native — à appeler synchrone au clic utilisateur.
 * open('' ,'_self')+close aide Chrome Android PWA ; pas de about:blank.
 */
export function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
    try {
        window.open('', '_self');
        window.close();
    } catch {
        /* ignore */
    }
}

/**
 * Se déconnecter / sortie ERP.
 * Signale AppSplash (écran exit + close) — sans reload vers splash Connect/Fermer.
 */
export function exitAppCompletely() {
    writeGateFlag(SPLASH_KEY, true);
    writeGateFlag(EXIT_KEY, true);
    writeGateFlag(WELCOME_KEY, false);
    tryNativeClose();
    try {
        window.dispatchEvent(new Event(EXIT_EVENT));
    } catch {
        /* ignore */
    }
    tryNativeClose();
}

/** Après déconnexion soft : réaffiche le splash (sans quitter). */
export function returnToAppSplash() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    window.location.assign('/app/');
}

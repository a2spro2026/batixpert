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

export function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
    try {
        // Certains Chrome Android / PWA standalone acceptent ce enchaînement
        window.open('', '_self');
        window.close();
    } catch {
        /* ignore */
    }
}

/**
 * Ferme l’app immédiatement (Fermer / Se déconnecter).
 * Pas d’écran « À bientôt » — retour bureau si le système le permet.
 */
export function exitAppCompletely() {
    writeGateFlag(SPLASH_KEY, true);
    writeGateFlag(EXIT_KEY, true);
    writeGateFlag(WELCOME_KEY, false);

    tryNativeClose();
    window.setTimeout(tryNativeClose, 40);
    window.setTimeout(tryNativeClose, 120);

    // Dernier recours : page vide puis nouvel essai de fermeture (pas de message UI)
    window.setTimeout(() => {
        try {
            window.location.replace('about:blank');
        } catch {
            /* ignore */
        }
        window.setTimeout(tryNativeClose, 80);
    }, 220);
}

/** Après déconnexion soft : réaffiche le splash (sans quitter). */
export function returnToAppSplash() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    window.location.assign('/app/');
}

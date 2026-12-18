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

/** Simple window.close — synchrone au geste. */
export function tryNativeClose() {
    try {
        window.close();
    } catch {
        /* ignore */
    }
}

/**
 * Quitter l’app tout de suite (Fermer / Se déconnecter).
 * À appeler en synchrone dans le handler du clic / pointerdown.
 *
 * 1) window.close() (PWA Chrome)
 * 2) Android standalone : intent HOME → écran d’accueil
 *    (Chrome refuse souvent close() après navigation dans l’ERP)
 */
export function leaveAppNow() {
    tryNativeClose();

    if (!isStandalonePwa()) return;

    const ua = navigator.userAgent || '';
    if (!/Android/i.test(ua)) return;

    // Intent Android : revenir au lanceur (home), sans about:blank.
    const intent =
        'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.HOME;end';
    try {
        const a = document.createElement('a');
        a.setAttribute('href', intent);
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
    } catch {
        /* ignore */
    }
    try {
        window.location.replace(intent);
    } catch {
        /* ignore */
    }
}

/** Signale l’UI d’exit + close (après leaveAppNow sur le geste). */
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

/** Après déconnexion soft : réaffiche le splash (sans quitter). */
export function returnToAppSplash() {
    writeGateFlag(SPLASH_KEY, false);
    writeGateFlag(EXIT_KEY, false);
    writeGateFlag(WELCOME_KEY, false);
    window.location.assign('/app/');
}

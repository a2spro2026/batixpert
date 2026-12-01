import { navigation } from '../config/navigation';

/** Première page autorisée (Voir requis sur la page). */
export function firstAllowedPath(can) {
    for (const section of navigation) {
        if (section.to && !section.children?.length && can(section.perm)) {
            return section.to;
        }
        for (const child of section.children || []) {
            if (child.disabled || !child.to) continue;
            if (can(child.perm)) return child.to;
        }
    }
    return null;
}

/** Permission « Voir » pour un pathname SPA (ex. /clients/fiches). */
export function permForPath(pathname) {
    const path = String(pathname || '').split('?')[0].replace(/\/+$/, '') || '/';

    for (const section of navigation) {
        if (section.to && !section.children?.length) {
            if (path === section.to || (section.to !== '/' && path.startsWith(`${section.to}/`))) {
                return section.perm;
            }
        }
        for (const child of section.children || []) {
            if (!child.to) continue;
            if (path === child.to || path.startsWith(`${child.to}/`)) {
                return child.perm;
            }
        }
    }

    return null;
}

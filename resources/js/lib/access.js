import { navigation } from '../config/navigation';

/** Première page autorisée (hors dashboard si non permis). */
export function firstAllowedPath(can) {
    for (const section of navigation) {
        if (section.to && !section.children?.length && can(section.perm)) {
            return section.to;
        }
        for (const child of section.children || []) {
            if (child.disabled || !child.to) continue;
            if (can(child.perm) || can(section.perm)) {
                return child.to;
            }
        }
    }
    return null;
}

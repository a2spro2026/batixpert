/** Ignore espaces / casse : "Ste Techno Cim" ≡ "Ste TechnoCim". */
export function normalizeNameKey(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '');
}

/** Correspondance robuste entre un libellé saisi (client livré, fournisseur…) et un nom de fiche. */
export function namesMatch(a, b) {
    const ka = normalizeNameKey(a);
    const kb = normalizeNameKey(b);
    if (!ka || !kb) return false;
    return ka === kb;
}

/**
 * Point 2 (rendu serveur) — accès au localStorage sans planter côté serveur.
 * Pendant le rendu serveur il n'y a ni navigateur ni session : on se comporte
 * comme un visiteur non connecté (lecture = null, écriture ignorée).
 */
const disponible = (): boolean => {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false; // stockage bloqué par le navigateur (mode très strict)
  }
};

export const stockage = {
  getItem: (cle: string): string | null => (disponible() ? localStorage.getItem(cle) : null),
  setItem: (cle: string, valeur: string): void => { if (disponible()) localStorage.setItem(cle, valeur); },
  removeItem: (cle: string): void => { if (disponible()) localStorage.removeItem(cle); },
};

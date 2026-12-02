import { Espace } from '../../shared/connexion';

/**
 * État du parcours "mot de passe oublié" entre ses 3 pages, conservé dans
 * le sessionStorage (effacé à la fermeture de l'onglet, jamais partagé
 * entre onglets) : challenge du code, puis jeton de réinitialisation.
 */
const CLE = 'reinitialisation_mdp';

export interface EtatReinitialisation {
  email: string;
  /** Portail d'origine (candidat, pro, admin) : pour les liens « retour » */
  espace: Espace;
  email_masque: string;
  challenge: string;
  expireA: number;   // expiration du code (ms)
  renvoiA: number;   // renvoi possible à partir de (ms)
  jeton?: string;
  jetonExpireA?: number;
}

export function lireReinitialisation(): EtatReinitialisation | null {
  try {
    const etat = JSON.parse(sessionStorage.getItem(CLE) ?? 'null') as EtatReinitialisation | null;
    return etat?.challenge ? etat : null;
  } catch {
    return null;
  }
}

export function ecrireReinitialisation(etat: EtatReinitialisation): void {
  sessionStorage.setItem(CLE, JSON.stringify(etat));
}

export function majReinitialisation(champs: Partial<EtatReinitialisation>): void {
  const etat = lireReinitialisation();
  if (etat) ecrireReinitialisation({ ...etat, ...champs });
}

export function oublierReinitialisation(): void {
  sessionStorage.removeItem(CLE);
}

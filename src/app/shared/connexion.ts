import { DemandeOtp } from '../models/user/user-model';

/**
 * Trois portails de connexion distincts :
 *  - candidat (étudiants, chercheurs d'emploi) : /connexion, lié depuis le site public ;
 *  - pro (entreprises) : /pro/connexion, lien envoyé par email à la validation du compte ;
 *  - admin : /back-office/connexion, lié nulle part.
 * L'API refuse un compte qui ne se connecte pas depuis son portail.
 */
export type Espace = 'candidat' | 'pro' | 'admin';

export const PAGE_CONNEXION: Record<Espace, string> = {
  candidat: '/connexion',
  pro: '/pro/connexion',
  admin: '/back-office/connexion',
};

export const ESPACE_DU_ROLE: Record<string, Espace> = {
  etudiant: 'candidat',
  entreprise: 'pro',
  admin: 'admin',
};

/** Page de connexion adaptée à un rôle (candidat par défaut). */
export function pageConnexionDuRole(role: string | null | undefined): string {
  return PAGE_CONNEXION[ESPACE_DU_ROLE[role ?? ''] ?? 'candidat'];
}

/** Page d'accueil de chaque rôle après connexion. */
export const ESPACE_PAR_ROLE: Record<string, string> = {
  etudiant: '/dashboardetudiant',
  entreprise: '/entreprisedashboard',
  admin: '/admin',
};

/**
 * Connexion en deux étapes : la demande de code (challenge, email masqué,
 * page à rouvrir ensuite) passe de la page de connexion à la page de
 * vérification par le sessionStorage : elle disparaît à la fermeture de
 * l'onglet et n'est jamais partagée entre onglets.
 */
const CLE = 'connexion_otp';

export interface ConnexionEnAttente extends DemandeOtp {
  returnUrl: string | null;
  /** Portail d'origine : pour y revenir ("changer de compte", code expiré…) */
  espace: Espace;
  /** Instant (ms) d'expiration du code et de fin d'attente avant renvoi */
  expireA: number;
  renvoiA: number;
}

export function memoriserConnexion(demande: DemandeOtp, returnUrl: string | null, espace: Espace): void {
  const maintenant = Date.now();
  const valeur: ConnexionEnAttente = {
    ...demande,
    returnUrl,
    espace,
    expireA: maintenant + demande.expire_dans * 1000,
    renvoiA: maintenant + demande.renvoi_dans * 1000,
  };
  sessionStorage.setItem(CLE, JSON.stringify(valeur));
}

export function lireConnexion(): ConnexionEnAttente | null {
  try {
    const valeur = JSON.parse(sessionStorage.getItem(CLE) ?? 'null') as ConnexionEnAttente | null;
    return valeur?.challenge ? valeur : null;
  } catch {
    return null;
  }
}

export function majConnexion(champs: Partial<ConnexionEnAttente>): void {
  const actuelle = lireConnexion();
  if (actuelle) sessionStorage.setItem(CLE, JSON.stringify({ ...actuelle, ...champs }));
}

export function oublierConnexion(): void {
  sessionStorage.removeItem(CLE);
}

/** Adresse interne uniquement (pas de redirection vers un site externe). */
export function urlRetourSure(url: string | null | undefined): string | null {
  return url && url.startsWith('/') && !url.startsWith('//') ? url : null;
}

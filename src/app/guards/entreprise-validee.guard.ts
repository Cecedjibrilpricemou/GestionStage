import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthService } from '../services/Auth/auth-service';

/** Page "Mon dossier" (KYC) de l'espace entreprise. */
export const PAGE_DOSSIER = '/entreprisedashboard/dossier';

/**
 * KYC : tant que son dossier n'est pas validé, une entreprise n'accède qu'à
 * "Mon dossier" (informations légales, pièces, soumission). Les autres pages
 * de l'espace (offres, candidatures…) la redirigent vers son dossier.
 * Confort d'affichage : l'API refuse de toute façon ces actions (403).
 */
export const entrepriseValideeGuard: CanActivateChildFn = (route) => {
  const auth = inject(AuthService);
  if (route.routeConfig?.path === 'dossier' || auth.entrepriseValidee()) return true;
  return inject(Router).createUrlTree([PAGE_DOSSIER]);
};

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/Auth/auth-service';
import { pageConnexionDuRole } from '../shared/connexion';

/**
 * Garde de route par rôle.
 *
 * Corrections lot 3 :
 *  - un visiteur NON connecté est envoyé vers la connexion (et non vers
 *    "Accès refusé"), avec "returnUrl" pour revenir ensuite à la page voulue
 *    (ex. : cliquer "Postuler" sur l'accueil -> connexion -> formulaire) ;
 *  - un token expiré est détecté ici, avant tout appel à l'API.
 *
 * Portails : on renvoie vers la connexion du rôle attendu par la page
 * (espace entreprise -> /pro/connexion, admin -> /back-office/connexion).
 *
 * Rappel : cette garde n'est qu'un confort d'affichage. La vraie sécurité
 * est côté API (middlewares de rôle du lot 1).
 */
export const RoleGuard = (allowedRoles: string[]): CanActivateFn => {
  return (_route, state) => {
    const router = inject(Router);
    const auth = inject(AuthService);

    if (!auth.estAuthentifie()) {
      const expiree = auth.getToken().token_key !== null; // token présent mais périmé
      auth.clearSession();
      return router.createUrlTree([pageConnexionDuRole(allowedRoles[0])], {
        queryParams: { returnUrl: state.url, ...(expiree ? { session: 'expiree' } : {}) },
      });
    }

    const role = auth.getRole();
    if (role && allowedRoles.includes(role)) {
      return true;
    }

    return router.createUrlTree(['/unauthorized']);
  };
};

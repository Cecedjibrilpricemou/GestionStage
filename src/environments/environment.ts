/**
 * Configuration de PRODUCTION (utilisée par "ng build").
 * En développement ("ng serve"), Angular remplace ce fichier par
 * environment.development.ts (voir "fileReplacements" dans angular.json).
 *
 * Correction lot 3 : ce fichier était vide ({}) et tous les services
 * importaient directement environment.development -> le build de
 * production pointait quand même vers l'API locale.
 * Déploiement (VPS) : le front et l'API sont servis sur le même domaine,
 * Nginx transmet /api à Laravel (pas de CORS, pas d'URL à changer).
 */
export const environment = {
  production: true,
  API_BASE: '/api', // même domaine : Nginx sert le front et transmet /api à Laravel
  /** Surveillance des erreurs (Sentry). Vide = désactivée. Remplie à la construction
   * de l'image Docker par l'argument SENTRY_DSN (voir Dockerfile). */
  sentryDsn: '',
};

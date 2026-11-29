/**
 * Configuration de PRODUCTION (utilisée par "ng build").
 * En développement ("ng serve"), Angular remplace ce fichier par
 * environment.development.ts (voir "fileReplacements" dans angular.json).
 *
 * Correction lot 3 : ce fichier était vide ({}) et tous les services
 * importaient directement environment.development -> le build de
 * production pointait quand même vers l'API locale.
 * -> Remplacer API_BASE par l'URL de l'API en ligne au déploiement.
 */
export const environment = {
  production: true,
  API_BASE: 'http://127.0.0.1:8000/api',
};

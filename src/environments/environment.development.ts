/**
 * Configuration de DÉVELOPPEMENT (utilisée par "ng serve").
 *
 * API_BASE = '/api' : les appels partent vers le serveur Angular lui-même
 * (http://localhost:4200/api/...), qui les transmet à l'API Laravel sur
 * http://127.0.0.1:8000 grâce au proxy (proxy.conf.json, déclaré dans
 * angular.json > serve > options > proxyConfig).
 * Avantages : une seule adresse côté navigateur, pas de problème CORS.
 */
export const environment = {
  production: false,
  API_BASE: '/api',
  /** Surveillance des erreurs (Sentry) : vide = désactivée */
  sentryDsn: '',
};

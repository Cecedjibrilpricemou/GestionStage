import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { API_SERVEUR, SITE_URL } from './interceptors/api-serveur';

/**
 * Point 2 — configuration du rendu serveur.
 * API_INTERNE : adresse de l'API joignable depuis le conteneur du front
 * (ex. http://api:8080 sur le réseau Docker ; en local http://127.0.0.1:8000).
 * SITE_URL : adresse publique du site (ex. https://emploistage.com), utilisée
 * dans les liens canoniques et les aperçus de partage.
 */
const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: SITE_URL, useValue: (process.env['SITE_URL'] ?? '').replace(/\/+$/, '') },
    { provide: API_SERVEUR, useValue: (process.env['API_INTERNE'] ?? 'http://127.0.0.1:8000').replace(/\/+$/, '') },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);

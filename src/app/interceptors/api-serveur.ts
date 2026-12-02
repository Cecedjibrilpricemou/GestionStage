import { HttpInterceptorFn } from '@angular/common/http';
import { inject, InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * Point 2 (rendu serveur) — adresse de l'API vue depuis le serveur du front.
 * Fournie seulement dans la configuration serveur (app.config.server.ts).
 * Dans le navigateur, les appels restent relatifs ("/api/...").
 */
export const API_SERVEUR = new InjectionToken<string>('API_SERVEUR');

/** Adresse publique du site (SITE_URL), pour les liens canoniques générés par le serveur. */
export const SITE_URL = new InjectionToken<string>('SITE_URL');

/** Côté serveur : "/api/offre" devient "http://api-interne/api/offre" (adresse absolue obligatoire). */
export const apiServeurInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_SERVEUR, { optional: true });
  if (!base || !req.url.startsWith(environment.API_BASE)) return next(req);
  return next(req.clone({ url: base + req.url }));
};

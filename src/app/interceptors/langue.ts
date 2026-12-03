import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { LANGUE } from '../shared/preferences/langue';

/** Point 12 : l'API connaît la langue de l'utilisateur (en-tête standard Accept-Language). */
export const langueInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.API_BASE)) return next(req);
  return next(req.clone({ setHeaders: { 'Accept-Language': inject(LANGUE) } }));
};

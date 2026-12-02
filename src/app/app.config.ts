import { ApplicationConfig, ErrorHandler, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';
import { ParametresService } from './services/parametres/parametres-service';
import { Surveillance } from './shared/surveillance';

// Lot 4 : formats français (dates "29 nov. 2026", montants "1 500 000")
registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      // Lot 3 : permet les liens vers une section (ex. "/#stages" depuis l'espace
      // étudiant) et remonte en haut de page à chaque changement d'écran.
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useValue: 'fr' },
    // Paramètres du site (nom, contact, textes...) chargés au démarrage
    provideAppInitializer(() => inject(ParametresService).charger()),
    // Surveillance des erreurs (Sentry), active seulement si une clé est configurée
    { provide: ErrorHandler, useExisting: Surveillance },
    provideAppInitializer(() => { inject(Surveillance).demarrer(); }),
  ],
};

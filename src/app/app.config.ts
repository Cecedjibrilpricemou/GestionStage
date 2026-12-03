import { ApplicationConfig, ErrorHandler, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/auth-interceptor';
import { apiServeurInterceptor } from './interceptors/api-serveur';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { ParametresService } from './services/parametres/parametres-service';
import { Surveillance } from './shared/surveillance';
import { LANGUE, LangueService } from './shared/preferences/langue';
import { chargerDictionnaire } from './shared/preferences/traduction';
import { ThemeService } from './shared/preferences/theme';
import { langueInterceptor } from './interceptors/langue';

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
    // Point 2 : fetch (requis par le rendu serveur) ; côté serveur, l'API est appelée en adresse absolue
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, langueInterceptor, apiServeurInterceptor])),
    // Point 2 : reprise de la page rendue par le serveur (les données déjà chargées ne sont pas redemandées)
    provideClientHydration(withEventReplay()),
    // Point 12 : dates et nombres au format de la langue choisie (fr ou en)
    { provide: LOCALE_ID, useFactory: () => (inject(LANGUE) === 'en' ? 'en' : 'fr') },
    provideAppInitializer(() => inject(LangueService).appliquer()),
    provideAppInitializer(() => chargerDictionnaire(inject(LANGUE))),
    provideAppInitializer(() => inject(ThemeService).demarrer()),
    // Paramètres du site (nom, contact, textes...) chargés au démarrage
    provideAppInitializer(() => inject(ParametresService).charger()),
    // Surveillance des erreurs (Sentry), active seulement si une clé est configurée
    { provide: ErrorHandler, useExisting: Surveillance },
    provideAppInitializer(() => { inject(Surveillance).demarrer(); }),
  ],
};

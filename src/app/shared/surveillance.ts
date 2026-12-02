import { ErrorHandler, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

type ModuleSentry = typeof import('@sentry/angular');

/**
 * Surveillance des erreurs du front (Sentry).
 *  - Désactivée tant qu'aucune clé n'est configurée (environment.sentryDsn
 *    vide) : Sentry n'est alors même pas téléchargé par le navigateur.
 *  - Clé fournie à la construction de l'image Docker (argument SENTRY_DSN).
 *  - Aucune donnée personnelle envoyée : ni adresse IP, ni email, ni contenu
 *    des formulaires ; les adresses sont nettoyées de leurs paramètres.
 */
@Injectable({ providedIn: 'root' })
export class Surveillance extends ErrorHandler {
  private sentry: ModuleSentry | null = null;

  /** Charge Sentry à la demande (uniquement si une clé est configurée). */
  async demarrer(): Promise<void> {
    const dsn = environment.sentryDsn;
    if (!dsn) return;
    try {
      const Sentry = await import('@sentry/angular');
      Sentry.init({
        dsn,
        environment: environment.production ? 'production' : 'developpement',
        tracesSampleRate: 0,
        beforeSend: (evenement) => {
          if (evenement.request?.url) evenement.request.url = evenement.request.url.split('?')[0];
          delete evenement.user;
          return evenement;
        },
      });
      this.sentry = Sentry;
    } catch {
      // Sentry indisponible (bloqueur de publicité, réseau) : l'application continue
    }
  }

  override handleError(erreur: unknown): void {
    super.handleError(erreur); // garde l'affichage dans la console
    this.sentry?.captureException(erreur);
  }
}

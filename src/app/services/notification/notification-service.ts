import { inject, Injectable, signal } from '@angular/core';
import { LANGUE } from '../../shared/preferences/langue';
import { traduire } from '../../shared/preferences/traduction';

export type TypeNotification = 'succes' | 'erreur' | 'avertissement' | 'info';

export interface Notification {
  id: number;
  type: TypeNotification;
  message: string;
}

/**
 * Notifications "toast" de l'application (coin supérieur droit).
 *
 * Remplace les console.log / alert() / confirm() utilisés jusqu'ici comme
 * retour utilisateur : l'étudiant voyait rien quand une action réussissait
 * ou échouait. Affichées par <app-toasts> (placé dans app.html).
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private langue = inject(LANGUE);
  private compteur = 0;
  readonly notifications = signal<Notification[]>([]);

  succes(message: string): void { this.afficher('succes', message); }
  erreur(message: string): void { this.afficher('erreur', message, 7000); }
  avertissement(message: string): void { this.afficher('avertissement', message); }
  info(message: string): void { this.afficher('info', message); }

  fermer(id: number): void {
    this.notifications.update((liste) => liste.filter((n) => n.id !== id));
  }

  private afficher(type: TypeNotification, message: string, dureeMs = 4500): void {
    // Point 12 : messages du front et de l'API traduits s'ils figurent dans le dictionnaire
    message = traduire(this.langue, message);
    // Évite d'empiler deux fois le même message (ex. plusieurs requêtes en 401)
    if (this.notifications().some((n) => n.message === message)) return;

    const id = ++this.compteur;
    this.notifications.update((liste) => [...liste, { id, type, message }]);
    setTimeout(() => this.fermer(id), dureeMs);
  }
}

import { TPipe } from '../shared/preferences/traduction';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Messagesservice } from '../services/message/messagesservice';
import { MessageModel } from '../models/message-model/message-model';

/**
 * Messages reçus via le formulaire de contact de l'accueil (admin) — lot 4.
 * Lecture du message complet + réponse directe par email (lien mailto).
 */
@Component({
  selector: 'app-messagecomponent',
  imports: [TPipe, DatePipe],
  templateUrl: './messagecomponent.html',
})
export class Messagecomponent implements OnInit {
  private messageService = inject(Messagesservice);

  readonly messages = signal<MessageModel[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal(false);
  readonly recherche = signal('');
  readonly ouvert = signal<MessageModel | null>(null);

  readonly affiches = computed(() => {
    const terme = this.recherche().trim().toLowerCase();
    return terme
      ? this.messages().filter((m) => `${m.nom} ${m.email} ${m.sujet} ${m.message}`.toLowerCase().includes(terme))
      : this.messages();
  });

  /** Lien "Répondre" : ouvre la messagerie avec l'objet pré-rempli */
  lienReponse(m: MessageModel): string {
    return `mailto:${m.email}?subject=${encodeURIComponent('Re : ' + m.sujet)}`;
  }

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set(false);
    this.messageService.getmessages().subscribe({
      next: (liste) => {
        this.messages.set(liste);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set(true);
        this.chargement.set(false);
      },
    });
  }
}

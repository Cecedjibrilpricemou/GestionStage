import { TPipe } from '../../shared/preferences/traduction';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EntetePublique } from '../../shared/entete-publique/entete-publique';
import { OffreService } from '../../services/offre/offre-service';

/**
 * Point 1 — lien "Ne plus recevoir ces alertes" de l'email.
 * La désinscription ne se fait qu'après un clic (un lien ouvert par un
 * antivirus ou un aperçu de messagerie ne désinscrit personne).
 */
@Component({
  selector: 'app-alertes-desinscription',
  imports: [TPipe, RouterLink, EntetePublique],
  template: `
    <div class="page-publique">
      <app-entete-publique />
      <main class="container py-4 py-md-5" style="max-width: 560px">
        <div class="gs-carte p-4 text-center">
          <i class="ri-mail-close-line text-primary" style="font-size: 2.5rem" aria-hidden="true"></i>
          <h1 class="h4 text-primary fw-semibold mt-2">{{ 'Alertes d\\'offres par email' | t }}</h1>
          @switch (etat()) {
            @case ('lien-invalide') {
              <p class="text-danger mb-3">{{ 'Ce lien est incomplet. Utilisez le lien reçu dans l\\'email, ou désactivez les alertes depuis votre profil.' | t }}</p>
              <a routerLink="/connexion" class="btn btn-primary">{{ 'Se connecter' | t }}</a>
            }
            @case ('fait') {
              <p class="mb-3" role="status">{{ message() | t }}</p>
              <a routerLink="/" class="btn btn-light border">{{ 'Voir les offres' | t }}</a>
            }
            @default {
              <p class="mb-3">{{ 'Vous ne recevrez plus d\\'email lorsque de nouvelles offres correspondent à votre profil.' | t }}</p>
              @if (etat() === 'erreur') {
                <p class="text-danger small" role="alert">{{ message() | t }}</p>
              }
              <button type="button" class="btn btn-primary" (click)="confirmer()" [disabled]="etat() === 'envoi'">
                @if (etat() === 'envoi') { <span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> }
                {{ 'Ne plus recevoir ces alertes' | t }}
              </button>
            }
          }
        </div>
      </main>
    </div>
  `,
})
export class AlertesDesinscription {
  private offreService = inject(OffreService);
  private parametres = inject(ActivatedRoute).snapshot.queryParamMap;

  private readonly utilisateur = this.parametres.get('u') ?? '';
  private readonly signature = this.parametres.get('signature') ?? '';

  readonly etat = signal<'pret' | 'envoi' | 'fait' | 'erreur' | 'lien-invalide'>(
    /^\d+$/.test(this.utilisateur) && this.signature ? 'pret' : 'lien-invalide'
  );
  readonly message = signal('');

  confirmer(): void {
    this.etat.set('envoi');
    this.offreService.desinscrireAlertes(this.utilisateur, this.signature).subscribe({
      next: (r) => { this.message.set(r.message); this.etat.set('fait'); },
      error: (err) => {
        this.message.set(err?.status === 403
          ? "Ce lien n'est plus valide. Désactivez les alertes depuis votre profil."
          : 'La demande n’a pas abouti. Réessayez dans un instant.');
        this.etat.set('erreur');
      },
    });
  }
}

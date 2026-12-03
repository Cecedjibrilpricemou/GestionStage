import { TPipe } from '../preferences/traduction';
import { Component, HostListener, input, output } from '@angular/core';

/**
 * Fenêtre de confirmation réutilisable (remplace window.confirm()).
 *
 * Utilisation :
 *   <app-confirmation [ouvert]="!!aSupprimer()" titre="Supprimer l'offre ?"
 *     message="Cette action est définitive." libelleConfirmer="Supprimer"
 *     [danger]="true" [enCours]="suppression()"
 *     (confirmer)="supprimer()" (annuler)="aSupprimer.set(null)" />
 */
@Component({
  selector: 'app-confirmation',
  imports: [TPipe],
  template: `
    @if (ouvert()) {
      <div class="gs-modale-fond" (click)="annuler.emit()"></div>
      <div class="gs-modale gs-carte p-4" role="alertdialog" aria-modal="true" aria-labelledby="titre-confirmation">
        <h5 id="titre-confirmation" class="text-primary fw-semibold">{{ titre() | t }}</h5>
        <p class="mb-4" style="font-size: 1rem">{{ message() | t }}</p>
        <!-- Contenu facultatif (ex. motif d'un refus) -->
        <ng-content />
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-light border" (click)="annuler.emit()">{{ 'Annuler' | t }}</button>
          <button type="button" class="btn" [class.btn-danger]="danger()" [class.btn-primary]="!danger()"
            [disabled]="enCours()" (click)="confirmer.emit()">
            @if (enCours()) { <span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> }
            {{ libelleConfirmer() | t }}
          </button>
        </div>
      </div>
    }
  `,
})
export class Confirmation {
  readonly ouvert = input(false);
  readonly titre = input('Confirmer ?');
  readonly message = input('');
  readonly libelleConfirmer = input('Confirmer');
  readonly danger = input(false);
  readonly enCours = input(false);
  readonly confirmer = output<void>();
  readonly annuler = output<void>();

  /** Échap ferme la fenêtre (comportement attendu d'une boîte de dialogue) */
  @HostListener('document:keydown.escape')
  surEchap(): void {
    if (this.ouvert() && !this.enCours()) this.annuler.emit();
  }
}

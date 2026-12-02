import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { EntrepriseService } from '../../services/Inscription/entreprise-service';
import { UserService } from '../../services/user/user-service';
import { NotificationService } from '../../services/notification/notification-service';
import { mesentreprise } from '../../models/Entreprise/entreprise-model';
import { Confirmation } from '../../shared/confirmation/confirmation';
import { FormsModule } from '@angular/forms';
import { infoStatutEntreprise } from '../../shared/statut-entreprise';
import { messageErreurApi } from '../../shared/statut-candidature';

type Action = { type: 'refuser' | 'supprimer'; compte: mesentreprise };

/**
 * Gestion des entreprises (admin) — lot 4.
 * Corrections : le statut de chaque entreprise s'affiche (l'API ne le
 * renvoyait pas), la liste se met à jour après validation (avant : il
 * fallait recharger la page), confirmations intégrées au lieu de
 * window.confirm(), suppression de compte, recherche et filtres.
 */
@Component({
  selector: 'app-entrepriseliste',
  imports: [DatePipe, FormsModule, Confirmation],
  templateUrl: './entrepriseliste.html',
})
export class Entrepriseliste implements OnInit {
  private entrepriseService = inject(EntrepriseService);
  private userService = inject(UserService);
  private notifications = inject(NotificationService);

  readonly comptes = signal<mesentreprise[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal(false);
  readonly recherche = signal('');
  readonly filtre = signal('');
  readonly action = signal<Action | null>(null);
  readonly enCours = signal<string | null>(null);
  readonly infoStatut = infoStatutEntreprise;

  readonly filtres = [
    { valeur: '', libelle: 'Toutes' },
    { valeur: 'en_cours', libelle: 'À valider' },
    { valeur: 'valider', libelle: 'Validées' },
    { valeur: 'annuler', libelle: 'Refusées' },
  ];

  readonly affichees = computed(() => {
    const terme = this.recherche().trim().toLowerCase();
    return this.comptes().filter(
      (c) =>
        (!this.filtre() || c.entreprise?.statut === this.filtre()) &&
        (!terme || `${c.entreprise?.nom_entreprise} ${c.email} ${c.entreprise?.secteur_activite}`.toLowerCase().includes(terme))
    );
  });

  compter(statut: string): number {
    return statut ? this.comptes().filter((c) => c.entreprise?.statut === statut).length : this.comptes().length;
  }

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set(false);
    this.entrepriseService.getEntreprisliste().subscribe({
      next: (data) => {
        this.comptes.set(data.liste_des_entreprises);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set(true);
        this.chargement.set(false);
      },
    });
  }

  valider(compte: mesentreprise): void {
    this.enCours.set(compte.id);
    this.entrepriseService.ValidateEntreprise(compte.id).subscribe({
      next: (reponse) => {
        this.majStatut(compte, 'valider');
        // Le message indique si l'email avec le lien de l'espace pro est bien parti
        reponse.email_envoye ? this.notifications.succes(reponse.message) : this.notifications.avertissement(reponse.message);
      },
      error: (err) => this.echec(err),
    });
  }

  /** Motif du refus (facultatif), envoyé à l'entreprise par email */
  motifRefus = '';

  confirmerAction(): void {
    const a = this.action();
    if (!a) return;
    this.enCours.set(a.compte.id);

    if (a.type === 'refuser') {
      this.entrepriseService.CancelEntreprise(a.compte.id, this.motifRefus.trim() || null).subscribe({
        next: (reponse) => {
          this.majStatut(a.compte, 'annuler');
          reponse.email_envoye ? this.notifications.succes(reponse.message) : this.notifications.avertissement(reponse.message);
          this.action.set(null);
          this.motifRefus = '';
        },
        error: (err) => this.echec(err),
      });
    } else {
      this.userService.supprimerUtilisateur(a.compte.id).subscribe({
        next: () => {
          this.comptes.update((l) => l.filter((c) => c.id !== a.compte.id));
          this.notifications.succes('Compte entreprise supprimé.');
          this.enCours.set(null);
          this.action.set(null);
        },
        error: (err) => this.echec(err),
      });
    }
  }

  messageConfirmation(): string {
    const a = this.action();
    if (!a) return '';
    const nom = a.compte.entreprise?.nom_entreprise ?? a.compte.email;
    return a.type === 'refuser'
      ? `${nom} ne pourra pas se connecter et en sera informée par email. Vous pourrez la valider plus tard.`
      : `Le compte de ${nom}, ses offres et les candidatures reçues (CV compris) seront définitivement supprimés.`;
  }

  private majStatut(compte: mesentreprise, statut: 'valider' | 'annuler'): void {
    this.comptes.update((l) =>
      l.map((c) => (c.id === compte.id && c.entreprise ? { ...c, entreprise: { ...c.entreprise, statut } } : c))
    );
    this.enCours.set(null);
  }

  private echec(err: unknown): void {
    this.notifications.erreur(messageErreurApi(err, "L'action a échoué."));
    this.enCours.set(null);
    this.action.set(null);
  }
}

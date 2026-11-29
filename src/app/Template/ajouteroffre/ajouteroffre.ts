import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { OffreService } from '../../services/offre/offre-service';
import { NotificationService } from '../../services/notification/notification-service';
import { messageErreurApi } from '../../shared/statut-candidature';
import { DOMAINES, NIVEAUX, TYPES_OFFRE } from '../../shared/type-offre';

/** La date de fin ne peut pas précéder la date de début (même règle que l'API). */
function datesCoherentes(groupe: AbstractControl): ValidationErrors | null {
  const debut = groupe.get('date_debut')?.value;
  const fin = groupe.get('date_fin')?.value;
  return debut && fin && fin < debut ? { datesIncoherentes: true } : null;
}

/**
 * Formulaire d'offre — PUBLICATION et MODIFICATION (lot 4).
 *  - /entreprisedashboard/ajoutoffre          -> nouvelle offre
 *  - /entreprisedashboard/modification/:id    -> modification
 * Remplace deux écrans quasi identiques (ajouteroffre + modification-offre).
 *
 * Corrections : salaire facultatif (il était obligatoire alors que l'API
 * l'accepte vide), contrôle date de fin >= date de début, message de
 * longueur cohérent avec la règle, redirection après enregistrement,
 * notifications du thème au lieu de la librairie toastify chargée par CDN.
 */
@Component({
  selector: 'app-ajouteroffre',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './ajouteroffre.html',
})
export class Ajouteroffre implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private offreservice = inject(OffreService);
  private notifications = inject(NotificationService);

  readonly DESCRIPTION_MIN = 30;
  // Priorité 2 : type d'offre, domaine et niveau requis
  readonly TYPES_OFFRE = TYPES_OFFRE;
  readonly DOMAINES = DOMAINES;
  readonly NIVEAUX = NIVEAUX;
  /** id de l'offre modifiée (null = création) */
  offreId: number | null = null;
  readonly chargement = signal(false);
  readonly enregistrement = signal(false);

  readonly formajoutoffre = this.fb.group(
    {
      type: ['stage', Validators.required],
      titre: ['', [Validators.required, Validators.maxLength(255)]],
      domaine: ['', Validators.maxLength(100)],
      niveau_requis: ['', Validators.maxLength(60)],
      location: ['', Validators.required],
      duree: ['', [Validators.required, Validators.maxLength(10)]],
      salaire: [null as number | null, [Validators.min(0)]],
      date_debut: ['', Validators.required],
      date_fin: ['', Validators.required],
      description: ['', [Validators.required, Validators.minLength(this.DESCRIPTION_MIN)]],
    },
    { validators: datesCoherentes }
  );

  /** Un stage parle de "gratification", les autres offres de "salaire". */
  get libelleRemuneration(): string {
    return this.formajoutoffre.value.type === 'stage' ? 'Gratification' : 'Salaire';
  }

  get modeEdition(): boolean {
    return this.offreId !== null;
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.offreId = Number(id);
    this.chargement.set(true);
    this.offreservice.getOffreById(this.offreId).subscribe({
      next: (offre) => {
        this.formajoutoffre.patchValue({
          ...offre,
          salaire: offre.salaire !== null ? Number(offre.salaire) : null,
          type: offre.type ?? 'stage',
          domaine: offre.domaine ?? '',
          niveau_requis: offre.niveau_requis ?? '',
        } as any);
        this.chargement.set(false);
      },
      error: () => {
        this.notifications.erreur("Cette offre n'existe pas ou ne vous appartient pas.");
        this.router.navigate(['/entreprisedashboard/offre']);
      },
    });
  }

  invalide(nom: string): boolean {
    const champ = this.formajoutoffre.get(nom);
    return !!champ && champ.touched && champ.invalid;
  }

  onsubmit(): void {
    this.formajoutoffre.markAllAsTouched();
    if (this.formajoutoffre.invalid || this.enregistrement()) {
      return;
    }

    const valeurs = { ...this.formajoutoffre.getRawValue() } as any;
    if (valeurs.salaire === '' || valeurs.salaire === null) delete valeurs.salaire;
    // Champs facultatifs vides -> null (effacés côté API en modification)
    valeurs.domaine = valeurs.domaine?.trim() || null;
    valeurs.niveau_requis = valeurs.niveau_requis || null;

    this.enregistrement.set(true);
    const requete = this.modeEdition
      ? this.offreservice.updateOffre(this.offreId!, valeurs)
      : this.offreservice.AddOffer(valeurs);

    requete.subscribe({
      next: () => {
        this.notifications.succes(this.modeEdition ? 'Offre mise à jour.' : 'Offre publiée ! Elle est visible sur l’accueil et partageable.');
        this.router.navigate(['/entreprisedashboard/offre']);
      },
      error: (err) => {
        this.enregistrement.set(false);
        this.notifications.erreur(messageErreurApi(err, "L'enregistrement de l'offre a échoué."));
      },
    });
  }
}

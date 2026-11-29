import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../services/user/user-service';
import { NotificationService } from '../../services/notification/notification-service';
import { enregistrerFichier } from '../../services/candidature/candidature-service';
import { messageErreurApi } from '../../shared/statut-candidature';
import { TYPES_PROFIL } from '../../shared/type-offre';
import { erreurFichierCv } from '../../shared/fichier-cv';

const COMPETENCES_MAX = 20;
const PRESENTATION_MAX = 1500;

/**
 * Profil du candidat.
 * Lot 3 :
 *  - le téléphone accepte le format international (+224 620 00 00 00) ;
 *  - retours visibles : chargement, enregistrement, succès / erreur ;
 *  - les champs vides renvoyés par l'API (null) ne cassent plus le formulaire.
 *
 * Priorité 2 — profil enrichi, pour répondre à de vrais recrutements :
 *  - type de profil : étudiant, jeune diplômé ou professionnel (le parcours
 *    scolaire n'est plus obligatoire pour un professionnel) ;
 *  - ville, compétences (étiquettes), disponibilité et courte présentation,
 *    visibles par l'entreprise dans le dossier de candidature ;
 *  - CV enregistré UNE fois et réutilisé à chaque candidature.
 */
@Component({
  selector: 'app-profil',
  imports: [ReactiveFormsModule],
  templateUrl: './profil.html',
  styleUrl: './profil.css'
})
export class Profil implements OnInit {
  private userservice = inject(UserService);
  private notifications = inject(NotificationService);
  private fb = inject(FormBuilder);

  readonly chargement = signal(true);
  readonly enregistrement = signal(false);
  readonly TYPES_PROFIL = TYPES_PROFIL;
  readonly PRESENTATION_MAX = PRESENTATION_MAX;

  readonly niveaux = ['Bac', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Doctorat', 'Autre'];
  readonly disponibilites = ['Immédiate', 'Sous 1 mois', 'Sous 3 mois', 'Pendant les vacances', 'Week-ends uniquement'];

  profilForm: FormGroup = this.fb.group({
    type_profil: ['etudiant'],
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    niveau_etude: [''],
    filiere: [''],
    etablissement: [''],
    sexe: ['', Validators.required],
    age: [null as number | null, [Validators.min(14), Validators.max(100)]],
    // Même règle que l'API : chiffres et espaces, "+" optionnel, 8 à 20 caractères
    telephone: ['', [Validators.pattern(/^\+?[0-9 ]{8,20}$/)]],
    ville: ['', Validators.maxLength(100)],
    disponibilite: ['', Validators.maxLength(100)],
    presentation: ['', Validators.maxLength(PRESENTATION_MAX)],
  });

  /** Compétences : liste d'étiquettes (hors FormGroup, plus simple à manipuler) */
  readonly competences = signal<string[]>([]);
  readonly competencesModifiees = signal(false);

  // CV enregistré
  readonly aUnCv = signal(false);
  readonly cvEnCours = signal(false);
  readonly erreurCv = signal<string | null>(null);

  /** Le parcours scolaire n'est exigé que pour un étudiant ou un jeune diplômé */
  readonly typeProfil = signal<string>('etudiant');
  readonly parcoursObligatoire = computed(() => this.typeProfil() !== 'professionnel');

  ngOnInit(): void {
    this.profilForm.get('type_profil')!.valueChanges.subscribe((t) => this.appliquerType(t));

    this.userservice.getProfil().subscribe({
      next: (data) => {
        const { competences, a_un_cv, ...reste } = data ?? ({} as any);
        // On remplace les null par des valeurs vides pour les champs texte
        const propre = Object.fromEntries(
          Object.entries(reste).map(([cle, valeur]) => [cle, valeur ?? (cle === 'age' ? null : '')])
        );
        if (!propre['type_profil']) propre['type_profil'] = 'etudiant';
        this.profilForm.patchValue(propre);
        this.appliquerType(propre['type_profil'] as string);
        this.competences.set(competences ?? []);
        this.aUnCv.set(!!a_un_cv);
        this.chargement.set(false);
      },
      error: () => this.chargement.set(false)
    });
  }

  private appliquerType(type: string): void {
    this.typeProfil.set(type);
    for (const nom of ['niveau_etude', 'filiere', 'etablissement']) {
      const champ = this.profilForm.get(nom)!;
      champ.setValidators(type === 'professionnel' ? [] : [Validators.required]);
      champ.updateValueAndValidity({ emitEvent: false });
    }
  }

  champInvalide(nom: string): boolean {
    const champ = this.profilForm.get(nom);
    return !!champ && champ.touched && champ.invalid;
  }

  // ---------- Compétences ----------
  ajouterCompetence(champ: HTMLInputElement): void {
    const valeurs = champ.value.split(',').map((v) => v.trim().slice(0, 40)).filter(Boolean);
    champ.value = '';
    if (!valeurs.length) return;
    this.competences.update((liste) => {
      const nouvelles = valeurs.filter((v) => !liste.some((x) => x.toLowerCase() === v.toLowerCase()));
      return [...liste, ...nouvelles].slice(0, COMPETENCES_MAX);
    });
    this.competencesModifiees.set(true);
  }

  /** Entrée ou virgule valident l'étiquette ; Retour arrière sur champ vide retire la dernière */
  surToucheCompetence(event: KeyboardEvent, champ: HTMLInputElement): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.ajouterCompetence(champ);
    } else if (event.key === 'Backspace' && !champ.value && this.competences().length) {
      this.retirerCompetence(this.competences().length - 1);
    }
  }

  retirerCompetence(index: number): void {
    this.competences.update((liste) => liste.filter((_, i) => i !== index));
    this.competencesModifiees.set(true);
  }

  get competencesPleines(): boolean {
    return this.competences().length >= COMPETENCES_MAX;
  }

  // ---------- Enregistrement ----------
  onSubmit(): void {
    this.profilForm.markAllAsTouched();
    if (this.profilForm.invalid || this.enregistrement()) {
      this.notifications.avertissement('Vérifiez les champs signalés en rouge.');
      return;
    }

    // Les champs facultatifs vides sont envoyés à null (pour pouvoir les effacer)
    const valeurs: Record<string, unknown> = Object.fromEntries(
      Object.entries(this.profilForm.value).map(([cle, v]) => [cle, v === '' ? null : v])
    );
    valeurs['competences'] = this.competences();

    this.enregistrement.set(true);
    this.userservice.updateProfil(valeurs as any).subscribe({
      next: () => {
        this.enregistrement.set(false);
        this.profilForm.markAsPristine();
        this.competencesModifiees.set(false);
        this.notifications.succes('Profil enregistré.');
      },
      error: (err) => {
        this.enregistrement.set(false);
        this.notifications.erreur(messageErreurApi(err, "Le profil n'a pas pu être enregistré."));
      }
    });
  }

  // ---------- CV enregistré ----------
  onCvChoisi(event: Event): void {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];
    input.value = '';
    if (!fichier) return;

    const erreur = erreurFichierCv(fichier);
    this.erreurCv.set(erreur);
    if (erreur) return;

    this.cvEnCours.set(true);
    this.userservice.envoyerCvProfil(fichier).subscribe({
      next: () => {
        this.aUnCv.set(true);
        this.cvEnCours.set(false);
        this.notifications.succes('CV enregistré : il sera proposé à chaque candidature.');
      },
      error: (err) => {
        this.cvEnCours.set(false);
        this.erreurCv.set(messageErreurApi(err, "Le CV n'a pas pu être enregistré."));
      },
    });
  }

  telechargerCv(): void {
    this.userservice.telechargerCvProfil().subscribe({
      next: (blob) => enregistrerFichier(blob, 'mon-cv.pdf'),
      error: () => this.notifications.erreur('Impossible de télécharger le CV.'),
    });
  }

  supprimerCv(): void {
    this.cvEnCours.set(true);
    this.userservice.supprimerCvProfil().subscribe({
      next: () => {
        this.aUnCv.set(false);
        this.cvEnCours.set(false);
        this.notifications.info('CV retiré de votre profil. Vos candidatures déjà envoyées gardent le leur.');
      },
      error: (err) => {
        this.cvEnCours.set(false);
        this.notifications.erreur(messageErreurApi(err, 'Le CV n’a pas pu être retiré.'));
      },
    });
  }
}

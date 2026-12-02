import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import { EtudiantService } from '../../services/Inscription/etudiant-service';
import { DOMAINES, TYPES_PROFIL } from '../../shared/type-offre';
import { ArgumentAuth, AuthLayout, forceMotDePasse } from '../../shared/auth-layout/auth-layout';
import {
  anneesDiplome, CHAMPS_FACULTATIFS, CHAMPS_PAR_TYPE, DIPLOMES, EXPERIENCES, NIVEAUX_ETUDIANT, PAYS, PROFILS, TypeProfil,
} from '../../shared/profil-candidat';

const CHAMPS_PROFIL = ['etablissement', 'faculte', 'filiere', 'niveau_etude', 'domaine', 'annee_diplome', 'poste', 'experience'] as const;

/**
 * Inscription d'un candidat — étudiant, jeune diplômé ou professionnel.
 * Le choix du profil change le formulaire et son identité :
 *  - étudiant      : pays, université, faculté, filière, niveau (L1 → Doctorat) ;
 *  - jeune diplômé : pays, diplôme, domaine, année d'obtention, établissement (facultatif) ;
 *  - professionnel : pays, domaine, métier, années d'expérience.
 * Universités en saisie libre (plateforme panafricaine), avec suggestions
 * des établissements déjà saisis par d'autres membres.
 */
@Component({
  selector: 'app-etudiant',
  imports: [RouterLink, ReactiveFormsModule, AuthLayout],
  templateUrl: './etudiant.html',
  styleUrl: './etudiant.css',
})
export class Etudiant {
  private etudiantservice = inject(EtudiantService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);

  readonly TYPES_PROFIL = TYPES_PROFIL;
  readonly PROFILS = PROFILS;
  readonly PAYS = PAYS;
  readonly NIVEAUX_ETUDIANT = NIVEAUX_ETUDIANT;
  readonly DIPLOMES = DIPLOMES;
  readonly EXPERIENCES = EXPERIENCES;
  readonly DOMAINES = DOMAINES;
  readonly ANNEES = anneesDiplome();
  readonly arguments: ArgumentAuth[] = [
    { icone: 'ri-briefcase-4-line', titre: 'Stages, emplois, alternances', texte: 'Des offres d’entreprises vérifiées, partout en Afrique.' },
    { icone: 'ri-file-list-3-line', titre: 'Un profil, un CV, c’est tout', texte: 'Enregistrez-les une fois et postulez en un clic.' },
    { icone: 'ri-calendar-check-line', titre: 'Réponses suivies', texte: 'Entretiens et décisions arrivent directement dans votre espace.' },
  ];

  readonly envoiEnCours = signal(false);
  readonly erreur = signal<string | null>(null);
  showPassword = false;

  readonly formulaire = this.fb.nonNullable.group({
    type_profil: ['etudiant' as TypeProfil, Validators.required],
    pays: ['', Validators.required],
    etablissement: ['', Validators.maxLength(150)],
    faculte: ['', Validators.maxLength(150)],
    filiere: ['', Validators.maxLength(150)],
    niveau_etude: [''],
    domaine: ['', Validators.maxLength(100)],
    annee_diplome: [''],
    poste: ['', Validators.maxLength(150)],
    experience: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  readonly type = toSignal(this.formulaire.controls.type_profil.valueChanges, { initialValue: 'etudiant' as TypeProfil });
  readonly profil = computed(() => PROFILS[this.type()]);
  private readonly mdp = toSignal(this.formulaire.controls.password.valueChanges, { initialValue: '' });
  readonly force = computed(() => forceMotDePasse(this.mdp()));

  /** Universités déjà saisies par d'autres membres, filtrées par pays */
  readonly suggestions = toSignal(
    this.formulaire.controls.etablissement.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(250),
      distinctUntilChanged(),
      filter((v) => v.length >= 2),
      switchMap((q) => this.etudiantservice.suggestionsEtablissements(q, this.formulaire.controls.pays.value || null).pipe(
        map((r) => r.etablissements),
        catchError(() => of([] as string[])),
      )),
    ),
    { initialValue: [] as string[] },
  );

  constructor() {
    this.appliquerType('etudiant');
    this.formulaire.controls.type_profil.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((t) => { this.erreur.set(null); this.appliquerType(t); });
  }

  /** Active les champs du profil choisi (obligatoires sauf exception), désactive les autres. */
  private appliquerType(type: TypeProfil): void {
    const utiles = CHAMPS_PAR_TYPE[type];
    const facultatifs = CHAMPS_FACULTATIFS[type] ?? [];
    for (const nom of CHAMPS_PROFIL) {
      const champ = this.formulaire.controls[nom];
      if (utiles.includes(nom)) {
        champ.enable({ emitEvent: false });
        if (facultatifs.includes(nom)) champ.removeValidators(Validators.required);
        else champ.addValidators(Validators.required);
      } else {
        champ.disable({ emitEvent: false });
      }
      // Le niveau n'a pas les mêmes valeurs pour un étudiant et un diplômé
      if (nom === 'niveau_etude') champ.setValue('', { emitEvent: false });
      champ.markAsUntouched();
      champ.updateValueAndValidity({ emitEvent: false });
    }
  }

  invalide(nom: keyof typeof this.formulaire.controls): boolean {
    const c = this.formulaire.controls[nom];
    return c.enabled && c.touched && c.invalid;
  }

  onsubmit(): void {
    this.formulaire.markAllAsTouched();
    this.erreur.set(null);
    if (this.formulaire.invalid || this.envoiEnCours()) {
      if (this.formulaire.invalid) this.erreur.set('Complétez les champs signalés en rouge.');
      return;
    }

    this.envoiEnCours.set(true);
    // .value : seulement les champs du profil choisi (les autres sont désactivés)
    const valeurs: Record<string, unknown> = { ...this.formulaire.value };
    for (const [cle, v] of Object.entries(valeurs)) {
      if (typeof v === 'string') valeurs[cle] = v.trim() === '' ? null : v.trim();
    }
    if (valeurs['annee_diplome']) valeurs['annee_diplome'] = Number(valeurs['annee_diplome']);

    this.etudiantservice.InscriptionEtudiant(valeurs as any).subscribe({
      next: () => this.router.navigate(['/connexion'], { queryParams: { inscription: 'ok', email: valeurs['email'] } }),
      error: (err) => {
        this.envoiEnCours.set(false);
        // L'API renvoie { champ: ["message"] } (code 400)
        const corps = err?.error ?? {};
        const premier = Object.values(corps).find((v) => Array.isArray(v)) as string[] | undefined;
        this.erreur.set(premier?.[0] ?? corps.message ?? "L'inscription a échoué. Réessayez.");
      },
    });
  }
}

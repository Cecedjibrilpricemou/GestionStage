import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EtudiantService } from '../../services/Inscription/etudiant-service';
import { TYPES_PROFIL } from '../../shared/type-offre';
import { ArgumentAuth, AuthLayout, forceMotDePasse } from '../../shared/auth-layout/auth-layout';

/**
 * Inscription d'un candidat (étudiant, jeune diplômé ou professionnel).
 * Refonte : mise en page partagée AuthLayout, choix du profil en cartes,
 * jauge de robustesse du mot de passe, erreurs de l'API lisibles.
 * Après l'inscription : page de connexion avec email pré-rempli.
 */
@Component({
  selector: 'app-etudiant',
  imports: [RouterLink, ReactiveFormsModule, AuthLayout],
  templateUrl: './etudiant.html',
})
export class Etudiant {
  private etudiantservice = inject(EtudiantService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  readonly TYPES_PROFIL = TYPES_PROFIL;
  readonly arguments: ArgumentAuth[] = [
    { icone: 'ri-briefcase-4-line', titre: 'Stages, emplois, alternances', texte: 'Des offres d’entreprises vérifiées, filtrables par ville et par type.' },
    { icone: 'ri-file-list-3-line', titre: 'Un profil, un CV, c’est tout', texte: 'Enregistrez-les une fois et postulez en un clic.' },
    { icone: 'ri-calendar-check-line', titre: 'Réponses suivies', texte: 'Entretiens et décisions arrivent directement dans votre espace.' },
  ];

  readonly envoiEnCours = signal(false);
  readonly erreur = signal<string | null>(null);
  showPassword = false;

  readonly formulaire = this.fb.nonNullable.group({
    type_profil: ['etudiant', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  private readonly mdp = toSignal(this.formulaire.controls.password.valueChanges, { initialValue: '' });
  readonly force = computed(() => forceMotDePasse(this.mdp()));

  invalide(nom: 'email' | 'password'): boolean {
    const c = this.formulaire.controls[nom];
    return c.touched && c.invalid;
  }

  onsubmit(): void {
    this.formulaire.markAllAsTouched();
    this.erreur.set(null);
    if (this.formulaire.invalid || this.envoiEnCours()) return;

    this.envoiEnCours.set(true);
    const valeurs = this.formulaire.getRawValue();
    this.etudiantservice.InscriptionEtudiant(valeurs as any).subscribe({
      next: () => this.router.navigate(['/authentification'], { queryParams: { inscription: 'ok', email: valeurs.email } }),
      error: (err) => {
        this.envoiEnCours.set(false);
        // L'API renvoie { email: ["L'email existe déjà."] } (code 400)
        const corps = err?.error ?? {};
        const premier = Object.values(corps).find((v) => Array.isArray(v)) as string[] | undefined;
        this.erreur.set(premier?.[0] ?? corps.message ?? "L'inscription a échoué. Réessayez.");
      },
    });
  }
}

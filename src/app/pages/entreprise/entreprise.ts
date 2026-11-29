import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EntrepriseService } from '../../services/Inscription/entreprise-service';
import { ParametresService } from '../../services/parametres/parametres-service';
import { DOMAINES } from '../../shared/type-offre';
import { ArgumentAuth, AuthLayout, forceMotDePasse } from '../../shared/auth-layout/auth-layout';

/**
 * Inscription d'une entreprise — refonte.
 *  - formulaire organisé en deux sections (entreprise / accès) ;
 *  - téléphone au format guinéen (+224 …) : l'ancien contrôle exigeait
 *    exactement 10 chiffres et refusait donc les numéros internationaux ;
 *  - la ville est bien enregistrée (le formulaire envoyait "location"
 *    alors que l'API attend "localisation" : elle était perdue) ;
 *  - après l'envoi : écran de confirmation expliquant la validation par
 *    l'administrateur (avant : redirection vers une connexion qui refusait
 *    le compte, sans explication).
 */
@Component({
  selector: 'app-entreprise',
  imports: [RouterLink, ReactiveFormsModule, AuthLayout],
  templateUrl: './entreprise.html',
})
export class Entreprise {
  private entrepriseservice = inject(EntrepriseService);
  private fb = inject(FormBuilder);
  readonly parametres = inject(ParametresService);

  readonly SECTEURS = DOMAINES;
  readonly arguments: ArgumentAuth[] = [
    { icone: 'ri-team-line', titre: 'Des candidats qualifiés', texte: 'Étudiants, jeunes diplômés et professionnels, avec profil et CV.' },
    { icone: 'ri-share-line', titre: 'Des offres qui circulent', texte: 'Chaque offre a sa page, à partager sur WhatsApp et LinkedIn.' },
    { icone: 'ri-shield-check-line', titre: 'Un compte vérifié', texte: 'Votre entreprise est validée par notre équipe : les candidats vous font confiance.' },
  ];

  readonly envoiEnCours = signal(false);
  readonly erreur = signal<string | null>(null);
  /** Inscription envoyée : affiche l'écran de confirmation */
  readonly envoye = signal<string | null>(null);
  showPassword = false;

  readonly formulaire = this.fb.nonNullable.group({
    nom_entreprise: ['', [Validators.required, Validators.maxLength(255)]],
    secteur_activite: ['', Validators.required],
    localisation: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    // Même règle que les autres téléphones : chiffres et espaces, "+" facultatif
    contact: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ]{8,20}$/)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  private readonly mdp = toSignal(this.formulaire.controls.password.valueChanges, { initialValue: '' });
  readonly force = computed(() => forceMotDePasse(this.mdp()));

  invalide(nom: keyof typeof this.formulaire.controls): boolean {
    const c = this.formulaire.controls[nom];
    return c.touched && c.invalid;
  }

  onsubmit(): void {
    this.formulaire.markAllAsTouched();
    this.erreur.set(null);
    if (this.formulaire.invalid || this.envoiEnCours()) return;

    this.envoiEnCours.set(true);
    const valeurs = this.formulaire.getRawValue();
    this.entrepriseservice.InscriptionEntreprise(valeurs as any).subscribe({
      next: () => {
        this.envoiEnCours.set(false);
        this.envoye.set(valeurs.email);
        window.scrollTo({ top: 0 });
      },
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

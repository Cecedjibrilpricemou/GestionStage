import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/Auth/auth-service';
import { LoginUser } from '../../models/user/user-model';
import { ArgumentAuth, AuthLayout } from '../../shared/auth-layout/auth-layout';
import { ESPACE_PAR_ROLE, memoriserConnexion, urlRetourSure } from '../../shared/connexion';

/**
 * Connexion — refonte de l'écran (mise en page partagée AuthLayout).
 *  - erreur de l'API affichée dans une alerte claire (avant : collée sous
 *    le champ email, même quand le problème venait du compte) ;
 *  - message de bienvenue après une inscription, email pré-rempli ;
 *  - "Mot de passe oublié ?" : parcours /mot-de-passe-oublie (code par email),
 *    avec l'email déjà saisi repris automatiquement ;
 *  - retrait de "Se souvenir de moi" et "Se connecter avec Google",
 *    qui n'étaient reliés à rien.
 *
 * Double authentification : un mot de passe correct ne suffit plus ;
 * l'API envoie un code à 6 chiffres par email et on passe à la page
 * /verification pour le saisir.
 */
@Component({
  selector: 'app-authentification',
  imports: [RouterLink, ReactiveFormsModule, AuthLayout],
  templateUrl: './authentification.html',
})
export class Authentification implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  readonly arguments: ArgumentAuth[] = [
    { icone: 'ri-search-eye-line', titre: 'Des offres vérifiées', texte: 'Chaque entreprise est validée par notre équipe avant de publier.' },
    { icone: 'ri-flashlight-line', titre: 'Postulez en un clic', texte: 'Votre CV est enregistré une fois, réutilisé à chaque candidature.' },
    { icone: 'ri-calendar-check-line', titre: 'Un suivi transparent', texte: 'Consultée, entretien, décision : vous savez où en est chaque dossier.' },
  ];

  /** Bandeau d'information (session expirée, inscription réussie, connexion requise) */
  readonly info = signal<string | null>(null);
  readonly erreur = signal<string | null>(null);
  readonly enCours = signal(false);
  showPassword = false;

  readonly authentification = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    if (params.get('session') === 'expiree') {
      this.info.set('Votre session a expiré. Reconnectez-vous pour continuer.');
    } else if (params.get('inscription') === 'ok') {
      this.info.set('Compte créé ! Connectez-vous pour compléter votre profil.');
    } else if (params.get('mdp') === 'modifie') {
      this.info.set('Votre mot de passe a été modifié. Connectez-vous avec le nouveau.');
    } else if (params.get('otp') === 'recommencer') {
      this.info.set('Pour votre sécurité, reconnectez-vous afin de recevoir un nouveau code.');
    } else if (params.get('returnUrl')?.includes('/postuler')) {
      this.info.set('Connectez-vous avec votre compte candidat pour postuler à cette offre.');
    }
    const email = params.get('email');
    if (email) this.authentification.patchValue({ email });

    // Déjà connecté (session valide) : inutile d'afficher le formulaire
    const role = this.authService.getRole();
    if (this.authService.estAuthentifie() && role && ESPACE_PAR_ROLE[role]) {
      this.router.navigateByUrl(ESPACE_PAR_ROLE[role]);
    }
  }

  /** Email tapé (valide) : transmis à la page "mot de passe oublié" */
  emailSaisi(): string | null {
    const c = this.authentification.controls.email;
    return c.valid ? c.value : null;
  }

  invalide(nom: 'email' | 'password'): boolean {
    const c = this.authentification.controls[nom];
    return c.touched && c.invalid;
  }

  onsubmit(): void {
    this.authentification.markAllAsTouched();
    this.erreur.set(null);
    if (this.authentification.invalid || this.enCours()) return;

    this.enCours.set(true);
    this.authService.loginUser(this.authentification.getRawValue() as LoginUser).subscribe({
      next: (demande) => {
        this.enCours.set(false);
        // Étape 2 : saisie du code reçu par email
        memoriserConnexion(demande, urlRetourSure(this.route.snapshot.queryParamMap.get('returnUrl')));
        this.router.navigate(['/verification']);
      },
      error: (err) => {
        this.enCours.set(false);
        // 429 et erreurs réseau sont déjà notifiés par l'intercepteur
        if (err.status !== 429 && err.status !== 0) {
          this.erreur.set(err?.error?.error ?? err?.error?.message ?? 'Connexion impossible, veuillez réessayer.');
        }
      },
    });
  }
}

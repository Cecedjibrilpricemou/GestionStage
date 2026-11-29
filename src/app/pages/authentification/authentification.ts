import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/Auth/auth-service';
import { LoginUser } from '../../models/user/user-model';
import { ParametresService } from '../../services/parametres/parametres-service';
import { ArgumentAuth, AuthLayout } from '../../shared/auth-layout/auth-layout';

/** Page d'accueil de chaque rôle après connexion. */
const ESPACE_PAR_ROLE: Record<string, string> = {
  etudiant: '/dashboardetudiant',
  entreprise: '/entreprisedashboard',
  admin: '/admin',
};

/**
 * Connexion — refonte de l'écran (mise en page partagée AuthLayout).
 *  - erreur de l'API affichée dans une alerte claire (avant : collée sous
 *    le champ email, même quand le problème venait du compte) ;
 *  - message de bienvenue après une inscription, email pré-rempli ;
 *  - "Mot de passe oublié ?" : tant que la réinitialisation n'est pas
 *    développée (reportée), on donne les contacts de l'administrateur au
 *    lieu d'envoyer vers des pages factices ;
 *  - retrait de "Se souvenir de moi" et "Se connecter avec Google",
 *    qui n'étaient reliés à rien.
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
  readonly parametres = inject(ParametresService);

  readonly arguments: ArgumentAuth[] = [
    { icone: 'ri-search-eye-line', titre: 'Des offres vérifiées', texte: 'Chaque entreprise est validée par notre équipe avant de publier.' },
    { icone: 'ri-flashlight-line', titre: 'Postulez en un clic', texte: 'Votre CV est enregistré une fois, réutilisé à chaque candidature.' },
    { icone: 'ri-calendar-check-line', titre: 'Un suivi transparent', texte: 'Consultée, entretien, décision : vous savez où en est chaque dossier.' },
  ];

  /** Bandeau d'information (session expirée, inscription réussie, connexion requise) */
  readonly info = signal<string | null>(null);
  readonly erreur = signal<string | null>(null);
  readonly enCours = signal(false);
  readonly aideMotDePasse = signal(false);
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
      next: (reponse) => {
        // NB : token, rôle et email sont déjà enregistrés par AuthService.loginUser
        this.enCours.set(false);
        const espace = ESPACE_PAR_ROLE[reponse.role];
        if (!espace) {
          this.router.navigate(['/unauthorized']);
          return;
        }
        // Retour à la page demandée avant la connexion (ex. "Postuler"),
        // uniquement vers une adresse interne (pas de redirection externe).
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const urlInterne = returnUrl?.startsWith('/') && !returnUrl.startsWith('//');
        this.router.navigateByUrl(urlInterne ? returnUrl! : espace);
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

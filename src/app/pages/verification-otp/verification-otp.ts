import { Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, viewChildren } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/Auth/auth-service';
import { NotificationService } from '../../services/notification/notification-service';
import { ArgumentAuth, AuthLayout } from '../../shared/auth-layout/auth-layout';
import { ConnexionEnAttente, ESPACE_PAR_ROLE, lireConnexion, majConnexion, oublierConnexion } from '../../shared/connexion';

const LONGUEUR = 6;

/**
 * Connexion — étape 2 : saisie du code à 6 chiffres reçu par email.
 *
 *  - 4 cases : passage automatique à la case suivante, retour arrière,
 *    flèches, collage du code entier, remplissage automatique du téléphone
 *    (autocomplete="one-time-code") ; validation dès le dernier chiffre ;
 *  - compte à rebours d'expiration (10 min) et du renvoi (60 s) ;
 *  - code faux : message avec les essais restants ; code expiré ou trop
 *    d'essais : retour à la connexion avec explication.
 */
@Component({
  selector: 'app-verification-otp',
  imports: [RouterLink, AuthLayout],
  templateUrl: './verification-otp.html',
  styleUrl: './verification-otp.css',
})
export class VerificationOtp implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  private notifications = inject(NotificationService);
  private destroyRef = inject(DestroyRef);

  readonly arguments: ArgumentAuth[] = [
    { icone: 'ri-shield-check-line', titre: 'Compte protégé', texte: 'Même avec votre mot de passe, personne ne peut entrer sans ce code.' },
    { icone: 'ri-time-line', titre: 'Code temporaire', texte: 'Il expire au bout de 10 minutes et ne sert qu’une seule fois.' },
    { icone: 'ri-mail-line', titre: 'Pas reçu ?', texte: 'Vérifiez vos courriers indésirables, puis demandez un nouveau code.' },
  ];

  readonly cases = viewChildren<ElementRef<HTMLInputElement>>('caseCode');
  readonly chiffres = signal<string[]>(Array(LONGUEUR).fill(''));
  readonly connexion = signal<ConnexionEnAttente | null>(null);
  readonly enCours = signal(false);
  readonly renvoiEnCours = signal(false);
  readonly erreur = signal<string | null>(null);
  readonly maintenant = signal(Date.now());

  readonly codeComplet = computed(() => this.chiffres().every((c) => c !== ''));
  readonly secondesAvantRenvoi = computed(() => Math.max(0, Math.ceil(((this.connexion()?.renvoiA ?? 0) - this.maintenant()) / 1000)));
  readonly secondesAvantExpiration = computed(() => Math.max(0, Math.ceil(((this.connexion()?.expireA ?? 0) - this.maintenant()) / 1000)));
  readonly expire = computed(() => !!this.connexion() && this.secondesAvantExpiration() === 0);

  ngOnInit(): void {
    const connexion = lireConnexion();
    if (!connexion) {
      // Accès direct sans être passé par la connexion
      this.router.navigate(['/authentification']);
      return;
    }
    this.connexion.set(connexion);

    const minuterie = setInterval(() => this.maintenant.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(minuterie));
    setTimeout(() => this.focus(0));
  }

  formatDuree(secondes: number): string {
    const m = Math.floor(secondes / 60);
    return `${m}:${String(secondes % 60).padStart(2, '0')}`;
  }

  // ---------- Saisie ----------
  surSaisie(index: number, event: Event): void {
    const champ = event.target as HTMLInputElement;
    if (this.enCours()) return; // vérification en cours : saisie ignorée
    const valeur = champ.value.replace(/\D/g, '');
    this.erreur.set(null);

    // Plusieurs chiffres d'un coup (remplissage automatique du téléphone)
    if (valeur.length > 1) {
      this.remplirDepuis(index, valeur);
      return;
    }
    this.chiffres.update((c) => c.map((x, i) => (i === index ? valeur : x)));
    champ.value = valeur;
    if (valeur && index < LONGUEUR - 1) this.focus(index + 1);
    this.validerSiComplet();
  }

  surTouche(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.chiffres()[index] && index > 0) {
      event.preventDefault();
      this.chiffres.update((c) => c.map((x, i) => (i === index - 1 ? '' : x)));
      this.focus(index - 1);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focus(index - 1);
    } else if (event.key === 'ArrowRight' && index < LONGUEUR - 1) {
      event.preventDefault();
      this.focus(index + 1);
    }
  }

  surCollage(index: number, event: ClipboardEvent): void {
    const texte = (event.clipboardData?.getData('text') ?? '').replace(/\D/g, '');
    if (!texte) return;
    event.preventDefault();
    this.remplirDepuis(index, texte);
  }

  private remplirDepuis(index: number, chiffres: string): void {
    this.chiffres.update((c) => c.map((x, i) => (i >= index && i - index < chiffres.length ? chiffres[i - index] : x)));
    this.focus(Math.min(index + chiffres.length, LONGUEUR - 1));
    this.validerSiComplet();
  }

  private focus(index: number): void {
    const champ = this.cases()[index]?.nativeElement;
    champ?.focus();
    champ?.select();
  }

  private validerSiComplet(): void {
    if (this.codeComplet()) this.valider();
  }

  // ---------- Vérification ----------
  valider(): void {
    const connexion = this.connexion();
    if (!connexion || !this.codeComplet() || this.enCours() || this.expire()) return;

    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.verifierOtp(connexion.challenge, this.chiffres().join('')).subscribe({
      next: (reponse) => {
        oublierConnexion();
        const espace = ESPACE_PAR_ROLE[reponse.role];
        if (!espace) {
          this.router.navigate(['/unauthorized']);
          return;
        }
        this.router.navigateByUrl(connexion.returnUrl ?? espace);
      },
      error: (err) => {
        this.enCours.set(false);
        if (err?.error?.recommencer) {
          this.recommencer(err.error.error);
          return;
        }
        if (err.status !== 429 && err.status !== 0) {
          this.erreur.set(err?.error?.error ?? err?.error?.message ?? 'Vérification impossible, réessayez.');
        }
        // Nouvelle saisie : on vide les cases et on revient à la première
        this.chiffres.set(Array(LONGUEUR).fill(''));
        this.cases().forEach((c) => (c.nativeElement.value = ''));
        this.focus(0);
      },
    });
  }

  renvoyer(): void {
    const connexion = this.connexion();
    if (!connexion || this.secondesAvantRenvoi() > 0 || this.renvoiEnCours()) return;

    this.renvoiEnCours.set(true);
    this.auth.renvoyerOtp(connexion.challenge).subscribe({
      next: (reponse) => {
        const maintenant = Date.now();
        const champs = { expireA: maintenant + reponse.expire_dans * 1000, renvoiA: maintenant + reponse.renvoi_dans * 1000 };
        majConnexion(champs);
        this.connexion.update((c) => (c ? { ...c, ...champs } : c));
        this.renvoiEnCours.set(false);
        this.erreur.set(null);
        this.notifications.succes(`Nouveau code envoyé à ${connexion.email_masque}.`);
        this.chiffres.set(Array(LONGUEUR).fill(''));
        this.cases().forEach((c) => (c.nativeElement.value = ''));
        this.focus(0);
      },
      error: (err) => {
        this.renvoiEnCours.set(false);
        if (err?.error?.recommencer) {
          this.recommencer(err.error.error);
        } else {
          this.erreur.set(err?.error?.error ?? "Le code n'a pas pu être renvoyé.");
        }
      },
    });
  }

  /** Code expiré, trop d'essais ou trop de renvois : retour à la connexion. */
  private recommencer(message?: string): void {
    oublierConnexion();
    if (message) this.notifications.avertissement(message);
    this.router.navigate(['/authentification'], { queryParams: { otp: 'recommencer' } });
  }

  changerDeCompte(): void {
    oublierConnexion();
  }
}

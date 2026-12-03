import { TPipe } from '../preferences/traduction';
import { PreferencesAffichage } from '../preferences/preferences-affichage';
import { Component, inject, input, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../logo/logo';
import { ParametresService } from '../../services/parametres/parametres-service';

/** Argument affiché dans le panneau de gauche (icône + texte) */
export interface ArgumentAuth {
  icone: string;
  titre: string;
  texte: string;
}

/**
 * Mise en page commune des écrans d'accès : connexion, inscription
 * candidat, inscription entreprise.
 *
 *  - écran partagé : à gauche un panneau de marque (bénéfices adaptés à la
 *    page), à droite le formulaire, seul et centré ;
 *  - mobile : le panneau se réduit à un bandeau compact, le formulaire
 *    passe en premier (pas de défilement inutile avant de pouvoir saisir) ;
 *  - les classes .auth-* (champs avec icône, choix en cartes, jauge de mot
 *    de passe, alertes) sont partagées par les trois pages : d'où
 *    ViewEncapsulation.None, toutes préfixées pour ne rien affecter ailleurs.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [TPipe, PreferencesAffichage, RouterLink, Logo],
  encapsulation: ViewEncapsulation.None,
  styleUrl: './auth-layout.css',
  template: `
    <div class="auth-page" [class]="'theme-' + theme()">
      <!-- Panneau de marque -->
      <aside class="auth-marque" aria-hidden="false">
        <div class="auth-marque-haut">
          <a routerLink="/" class="auth-logo" [aria-label]="'Retour à l\\'accueil' | t"><app-logo [hauteur]="36" /></a>
          <div class="d-flex align-items-center gap-2">
            <app-preferences-affichage fond="fonce" />
            @if (theme() !== 'admin') {
            <a routerLink="/" class="auth-retour"><i class="ri-arrow-left-line"></i><span>{{ 'Accueil' | t }}</span></a>
            }
          </div>
        </div>

        <div class="auth-marque-contenu">
          <span class="auth-surtitre">{{ surtitre() | t }}</span>
          <h1 class="auth-accroche">{{ accroche() | t }}</h1>
          <p class="auth-description">{{ (description() || parametres.p().description_courte) | t }}</p>

          @if (arguments().length) {
          <ul class="auth-arguments">
            @for (a of arguments(); track a.titre) {
            <li>
              <span class="auth-argument-icone"><i [class]="a.icone"></i></span>
              <span><strong>{{ a.titre | t }}</strong><small>{{ a.texte | t }}</small></span>
            </li>
            }
          </ul>
          }
        </div>

        <p class="auth-marque-bas">© {{ annee }} {{ parametres.p().nom_plateforme }} · {{ parametres.p().slogan | t }}</p>
      </aside>

      <!-- Formulaire -->
      <main class="auth-zone">
        <div class="auth-carte">
          <ng-content />
        </div>
      </main>
    </div>
  `,
})
export class AuthLayout {
  readonly parametres = inject(ParametresService);
  readonly annee = new Date().getFullYear();

  readonly surtitre = input('');
  readonly accroche = input('');
  readonly description = input('');
  readonly arguments = input<ArgumentAuth[]>([]);
  /** Identité visuelle du portail : candidat (par défaut), pro ou admin */
  readonly theme = input<'candidat' | 'pro' | 'admin'>('candidat');
}

/** Robustesse d'un mot de passe : 0 à 4 (longueur, chiffres, majuscules, symboles). */
export function forceMotDePasse(mdp: string): { niveau: number; libelle: string } {
  if (!mdp) return { niveau: 0, libelle: '' };
  let points = 0;
  if (mdp.length >= 8) points++;
  if (mdp.length >= 12) points++;
  if (/\d/.test(mdp) && /[a-zA-Z]/.test(mdp)) points++;
  if (/[A-Z]/.test(mdp) && /[a-z]/.test(mdp)) points++;
  if (/[^a-zA-Z0-9]/.test(mdp)) points++;
  const niveau = mdp.length < 8 ? 1 : Math.min(4, Math.max(2, points));
  const libelles = ['', 'Trop court', 'Correct', 'Bon', 'Excellent'];
  return { niveau, libelle: libelles[niveau] };
}

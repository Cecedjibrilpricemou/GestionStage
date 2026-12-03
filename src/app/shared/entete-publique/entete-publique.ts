import { TPipe } from '../preferences/traduction';
import { PreferencesAffichage } from '../preferences/preferences-affichage';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../logo/logo';
import { AuthService } from '../../services/Auth/auth-service';

/**
 * Priorité 2 — en-tête des pages publiques (offre, entreprise, postuler).
 * Un visiteur arrivé par un lien partagé (WhatsApp, LinkedIn) doit pouvoir
 * revenir aux offres ou se connecter sans passer par l'accueil.
 */
@Component({
  selector: 'app-entete-publique',
  // Point 2 : le serveur ne connaît pas la session ; le navigateur redessine l'entête
  host: { ngSkipHydration: 'true' },
  imports: [TPipe, PreferencesAffichage, RouterLink, Logo],
  template: `
    <header class="entete-publique">
      <a routerLink="/" class="logo" [aria-label]="'Accueil' | t"><app-logo /></a>
      <nav class="liens">
        <app-preferences-affichage fond="fonce" />
        <a routerLink="/" fragment="stages" class="lien"><i class="ri-search-line"></i><span>{{ 'Toutes les offres' | t }}</span></a>
        @if (!auth.estConnecte()) {
          <a routerLink="/connexion" class="btn btn-success btn-sm fw-semibold">{{ 'Se connecter' | t }}</a>
        } @else {
          <a [routerLink]="espace()" class="btn btn-success btn-sm fw-semibold">{{ 'Mon espace' | t }}</a>
        }
      </nav>
    </header>
  `,
  styles: `
    .entete-publique { display: flex; justify-content: space-between; align-items: center; gap: 1rem;
                       padding: .9rem clamp(1rem, 3vw, 2rem); background: var(--gs-primaire); }
    .logo { color: var(--gs-sur-fonce); font-size: 1.3rem; text-decoration: none; }
    .liens { display: flex; align-items: center; gap: 1rem; }
    .lien { color: rgba(245, 253, 255, .85); font-size: .95rem; text-decoration: none; display: inline-flex; gap: .3rem; align-items: center; }
    .lien:hover { color: var(--gs-accent); }
    @media (max-width: 480px) { .lien span { display: none; } }
  `,
})
export class EntetePublique {
  readonly auth = inject(AuthService);

  espace(): string {
    const role = this.auth.session()?.role;
    return role === 'admin' ? '/admin' : role === 'entreprise' ? '/entreprisedashboard' : '/dashboardetudiant';
  }
}

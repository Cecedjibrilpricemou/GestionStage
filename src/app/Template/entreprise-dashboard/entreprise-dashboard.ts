import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EspaceLayout, LienMenu } from '../../shared/espace-layout/espace-layout';

/**
 * Espace entreprise : mise en page commune (lot 4).
 * Remplace l'ancien menu sombre/violet (Tailwind + icônes Material chargées
 * depuis Google à chaque affichage) et le faux champ "Search..." inactif.
 */
@Component({
  selector: 'app-entreprise-dashboard',
  imports: [RouterOutlet, EspaceLayout],
  template: `
    <app-espace-layout libelleEspace="Espace entreprise" iconeEspace="ri-building-2-line" [liens]="liens">
      <router-outlet />
    </app-espace-layout>
  `,
})
export class EntrepriseDashboard {
  readonly liens: LienMenu[] = [
    { route: 'dashboard', libelle: 'Tableau de bord', icone: 'ri-dashboard-line' },
    { route: 'offre', libelle: 'Mes offres', icone: 'ri-briefcase-4-line' },
    { route: 'ajoutoffre', libelle: 'Publier une offre', icone: 'ri-add-circle-line' },
    { route: 'listecandidature', libelle: 'Candidatures reçues', icone: 'ri-team-line' },
    { route: 'parametre', libelle: 'Paramètres', icone: 'ri-settings-3-line' },
  ];
}

import { TPipe } from './shared/preferences/traduction';
import { Component, computed, inject } from '@angular/core';
import { ParametresService } from './services/parametres/parametres-service';
import { RouterOutlet } from '@angular/router';
import { Toasts } from './shared/toasts/toasts';

/*
 * Composant racine.
 * Lot 3 : retrait de HttpClientModule (inutile et déconseillé en mode
 * standalone : HttpClient est déjà fourni par provideHttpClient dans
 * app.config.ts) et ajout du conteneur de notifications.
 */
@Component({
  selector: 'app-root',
  imports: [TPipe, RouterOutlet, Toasts],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  /** Point 10 : bandeau visible partout en préproduction (évite de confondre avec la production) */
  private readonly parametres = inject(ParametresService);
  readonly preproduction = computed(() => this.parametres.p().environnement === 'staging');
}

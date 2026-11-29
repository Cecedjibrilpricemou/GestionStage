import { Component } from '@angular/core';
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
  imports: [RouterOutlet, Toasts],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {}

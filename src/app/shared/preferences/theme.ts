import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { stockage } from '../stockage';

/**
 * Point 12 — mode clair / sombre.
 * « auto » suit le réglage de l'appareil. Le choix est appliqué avant
 * l'affichage par un petit script dans index.html (pas de flash blanc),
 * puis tenu à jour ici. CSS : [data-theme="sombre"] dans styles.css,
 * data-bs-theme="dark" pour les composants Bootstrap.
 */
export type ModeTheme = 'clair' | 'sombre' | 'auto';
const CLE = 'gs_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private document = inject(DOCUMENT);
  private navigateur = isPlatformBrowser(inject(PLATFORM_ID));
  readonly mode = signal<ModeTheme>((stockage.getItem(CLE) as ModeTheme) || 'auto');
  readonly sombre = signal(false);

  demarrer(): void {
    if (!this.navigateur) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', () => this.appliquer());
    this.appliquer();
  }

  /** Bascule clair <-> sombre (le choix explicite remplace « auto ») */
  basculer(): void {
    this.mode.set(this.sombre() ? 'clair' : 'sombre');
    stockage.setItem(CLE, this.mode());
    this.appliquer();
  }

  private appliquer(): void {
    const sombre = this.mode() === 'sombre' || (this.mode() === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    this.sombre.set(sombre);
    const racine = this.document.documentElement;
    racine.setAttribute('data-theme', sombre ? 'sombre' : 'clair');
    racine.setAttribute('data-bs-theme', sombre ? 'dark' : 'light');
  }
}

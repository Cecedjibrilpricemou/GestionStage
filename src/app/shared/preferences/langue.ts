import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, InjectionToken, PLATFORM_ID, REQUEST } from '@angular/core';

/**
 * Point 12 — langue de l'interface (français par défaut, anglais).
 * La langue est fixée au démarrage de l'application (cookie, sinon navigateur) :
 * changer de langue recharge la page, ce qui met aussi à jour le format des
 * dates et des nombres (LOCALE_ID). Le serveur lit le même cookie : les pages
 * publiques sont rendues directement dans la bonne langue.
 */
export type Langue = 'fr' | 'en';
export const LANGUES: { code: Langue; libelle: string; court: string }[] = [
  { code: 'fr', libelle: 'Français', court: 'FR' },
  { code: 'en', libelle: 'English', court: 'EN' },
];
const COOKIE = 'gs_langue';

const valide = (v: string | null | undefined): Langue | null => (v === 'fr' || v === 'en' ? v : null);
const lireCookie = (cookies: string | null | undefined): Langue | null =>
  valide(cookies?.split(';').map((c) => c.trim().split('=')).find(([k]) => k === COOKIE)?.[1]);
const depuisNavigateur = (accept: string | null | undefined): Langue =>
  (accept ?? '').toLowerCase().trim().startsWith('en') ? 'en' : 'fr';

export const LANGUE = new InjectionToken<Langue>('LANGUE', {
  providedIn: 'root',
  factory: () => {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const doc = inject(DOCUMENT);
      return lireCookie(doc.cookie) ?? depuisNavigateur(navigator.language);
    }
    const requete = inject(REQUEST, { optional: true });
    return lireCookie(requete?.headers.get('cookie')) ?? depuisNavigateur(requete?.headers.get('accept-language'));
  },
});

@Injectable({ providedIn: 'root' })
export class LangueService {
  readonly courante = inject(LANGUE);
  private document = inject(DOCUMENT);

  /** Attribut lang de la page (lecteurs d'écran, moteurs de recherche) */
  appliquer(): void {
    this.document.documentElement.lang = this.courante;
  }

  changer(langue: Langue): void {
    if (langue === this.courante) return;
    this.document.cookie = `${COOKIE}=${langue}; path=/; max-age=31536000; SameSite=Lax`;
    this.document.location.reload();
  }
}

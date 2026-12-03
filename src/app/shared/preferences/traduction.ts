import { inject, Injectable, Pipe, PipeTransform } from '@angular/core';
import { LANGUE } from './langue';

/**
 * Point 12 — traduction : le texte français sert de clé (« Se connecter » | t).
 * Sans traduction connue, le texte français s'affiche : rien ne casse.
 * Variables : 'Bonjour {nom}' | t: { nom: prenom }
 */
/**
 * Dictionnaire de la langue courante. L'anglais n'est téléchargé que par les visiteurs
 * qui l'ont choisi (import dynamique au démarrage) : rien de plus pour les autres.
 */
let dictionnaire: Record<string, string> = {};

/** Appelé au démarrage (app.config.ts) : la langue ne change pas sans rechargement. */
export async function chargerDictionnaire(langue: string): Promise<void> {
  // Jamais vidé : côté serveur, ce module est partagé entre les requêtes (une page en français
  // n'utilise de toute façon pas le dictionnaire, voir traduire()).
  if (langue === 'en' && !Object.keys(dictionnaire).length) dictionnaire = (await import('./en')).EN;
}

export function traduire(langue: string, texte: string, valeurs?: Record<string, string | number | null | undefined>): string {
  let resultat = langue === 'en' ? (dictionnaire[texte] ?? dictionnaire[texte.replace(/\s+/g, ' ').trim()] ?? texte) : texte;
  if (valeurs) {
    for (const [cle, valeur] of Object.entries(valeurs)) resultat = resultat.replaceAll(`{${cle}}`, String(valeur ?? ''));
  }
  return resultat;
}

@Injectable({ providedIn: 'root' })
export class Traduction {
  private langue = inject(LANGUE);
  /** Pour les textes écrits dans le code (notifications, titres de page…) */
  t(texte: string, valeurs?: Record<string, string | number | null | undefined>): string {
    return traduire(this.langue, texte, valeurs);
  }
}

/** La langue ne change pas sans rechargement : le pipe peut rester « pur » (rapide). */
@Pipe({ name: 't' })
export class TPipe implements PipeTransform {
  private langue = inject(LANGUE);
  transform(texte: string | null | undefined, valeurs?: Record<string, string | number | null | undefined>): string {
    return texte ? traduire(this.langue, texte, valeurs) : '';
  }
}

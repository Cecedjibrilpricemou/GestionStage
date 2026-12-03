import { inject, Injectable, Pipe, PipeTransform } from '@angular/core';
import { LANGUE } from './langue';
import { EN } from './en';

/**
 * Point 12 — traduction : le texte français sert de clé (« Se connecter » | t).
 * Sans traduction connue, le texte français s'affiche : rien ne casse.
 * Variables : 'Bonjour {nom}' | t: { nom: prenom }
 */
export function traduire(langue: string, texte: string, valeurs?: Record<string, string | number | null | undefined>): string {
  let resultat = langue === 'en' ? (EN[texte] ?? EN[texte.replace(/\s+/g, ' ').trim()] ?? texte) : texte;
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

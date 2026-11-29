import { OffreModel } from '../models/offre/offre-model';
import { ProfilUtilisateur } from '../models/user/user-model';
import { TypeOffre } from './type-offre';

/**
 * Priorité 2 — recommandations d'offres, calculées dans le navigateur à
 * partir du profil (aucune donnée n'est envoyée ailleurs).
 *
 * Score simple et explicable (on affiche au candidat POURQUOI une offre
 * lui est proposée) :
 *  - type d'offre adapté au profil (étudiant -> stage, alternance ;
 *    jeune diplômé -> emploi, stage ; professionnel -> emploi, freelance) ;
 *  - même ville ;
 *  - compétences / filière retrouvées dans l'offre.
 * Les offres expirées ou déjà postulées sont exclues.
 */
const TYPES_PAR_PROFIL: Record<string, TypeOffre[]> = {
  etudiant: ['stage', 'alternance'],
  diplome: ['emploi', 'stage', 'alternance'],
  professionnel: ['emploi', 'freelance'],
};

export interface Recommandation {
  offre: OffreModel;
  score: number;
  raisons: string[];
}

/** Minuscules sans accents, pour comparer "Comptabilité" et "comptabilite" */
const normaliser = (t: string | null | undefined) =>
  (t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function recommanderOffres(
  offres: OffreModel[],
  profil: Partial<ProfilUtilisateur> | null,
  dejaPostulees: Set<number>,
  nombre = 4,
): Recommandation[] {
  const typesVoulus = TYPES_PAR_PROFIL[profil?.type_profil ?? 'etudiant'] ?? TYPES_PAR_PROFIL['etudiant'];
  const ville = normaliser(profil?.ville);
  const motsCles = [...(profil?.competences ?? []), profil?.filiere ?? '']
    .map(normaliser)
    .filter((m) => m.length >= 3);

  return offres
    .filter((o) => o.statut !== 'expire' && !dejaPostulees.has(Number(o.id)))
    .map((offre) => {
      let score = 0;
      const raisons: string[] = [];
      const texte = normaliser(`${offre.titre} ${offre.description} ${offre.domaine ?? ''}`);

      if (typesVoulus.includes(offre.type ?? 'stage')) {
        score += 2;
      }
      if (ville && normaliser(offre.location).includes(ville)) {
        score += 2;
        raisons.push(`À ${offre.location}`);
      }
      const trouves = motsCles.filter((m) => texte.includes(m));
      if (trouves.length) {
        score += 3 * Math.min(trouves.length, 3);
        raisons.push(trouves.length > 1 ? `${trouves.length} de vos compétences` : 'Correspond à votre profil');
      }
      if (offre.statut === 'en_cours') score += 0.5; // déjà démarrée : candidatures urgentes
      // Pertinence minimale : une compétence retrouvée si le profil en a,
      // sinon la même ville si elle est renseignée
      const pertinente = motsCles.length ? trouves.length > 0 : !ville || raisons.length > 0;
      return { offre, score: pertinente ? score : 0, raisons };
    })
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, nombre);
}

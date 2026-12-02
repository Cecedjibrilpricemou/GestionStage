/**
 * Profil candidat selon son type — mêmes listes que App\Support\ProfilCandidat (API).
 * Plateforme panafricaine : pays africains, système LMD, universités en saisie
 * libre (suggestions issues des établissements déjà saisis par les membres).
 */
export type TypeProfil = 'etudiant' | 'diplome' | 'professionnel';

export const PAYS = [
  'Afrique du Sud', 'Algérie', 'Angola', 'Bénin', 'Botswana', 'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cameroun',
  'Comores', 'Congo', "Côte d'Ivoire", 'Djibouti', 'Égypte', 'Érythrée', 'Eswatini', 'Éthiopie', 'Gabon', 'Gambie',
  'Ghana', 'Guinée', 'Guinée équatoriale', 'Guinée-Bissau', 'Kenya', 'Lesotho', 'Libéria', 'Libye', 'Madagascar',
  'Malawi', 'Mali', 'Maroc', 'Maurice', 'Mauritanie', 'Mozambique', 'Namibie', 'Niger', 'Nigeria', 'Ouganda',
  'RD Congo', 'République centrafricaine', 'Rwanda', 'Sao Tomé-et-Principe', 'Sénégal', 'Seychelles',
  'Sierra Leone', 'Somalie', 'Soudan', 'Soudan du Sud', 'Tanzanie', 'Tchad', 'Togo', 'Tunisie', 'Zambie', 'Zimbabwe',
  'Autre pays',
];

export const NIVEAUX_ETUDIANT = [
  { valeur: 'Licence 1', court: 'L1' }, { valeur: 'Licence 2', court: 'L2' }, { valeur: 'Licence 3', court: 'L3' },
  { valeur: 'Master 1', court: 'M1' }, { valeur: 'Master 2', court: 'M2' }, { valeur: 'Doctorat', court: 'Doctorat' },
];

export const DIPLOMES = ['Licence', 'Master', 'Doctorat'];

export const EXPERIENCES = [
  { valeur: '1-2', libelle: '1 à 2 ans' }, { valeur: '3-5', libelle: '3 à 5 ans' },
  { valeur: '6-10', libelle: '6 à 10 ans' }, { valeur: '10+', libelle: 'Plus de 10 ans' },
];

/** Années d'obtention proposées à un jeune diplômé (15 dernières années) */
export function anneesDiplome(): number[] {
  const annee = new Date().getFullYear();
  return Array.from({ length: 16 }, (_, i) => annee - i);
}

/** Textes et couleur propres à chaque profil (inscription, profil). */
export const PROFILS: Record<TypeProfil, {
  titre: string; accroche: string; section: string; sectionIcone: string; bouton: string;
}> = {
  etudiant: {
    titre: 'Trouvez le stage qui lance votre carrière.',
    accroche: 'Stages et alternances dans des entreprises vérifiées, partout en Afrique.',
    section: 'Votre parcours universitaire', sectionIcone: 'ri-book-open-line', bouton: 'Créer mon compte étudiant',
  },
  diplome: {
    titre: 'Décrochez votre premier emploi.',
    accroche: 'Mettez votre diplôme en avant auprès des recruteurs qui embauchent des profils juniors.',
    section: 'Votre diplôme', sectionIcone: 'ri-award-line', bouton: 'Créer mon compte jeune diplômé',
  },
  professionnel: {
    titre: 'Trouvez votre prochaine mission.',
    accroche: 'Emplois et missions freelance qui valorisent votre expérience.',
    section: 'Votre expérience', sectionIcone: 'ri-briefcase-4-line', bouton: 'Créer mon compte professionnel',
  },
};

/** Champs propres à chaque type (les autres sont désactivés dans les formulaires). */
export const CHAMPS_PAR_TYPE: Record<TypeProfil, string[]> = {
  etudiant: ['etablissement', 'faculte', 'filiere', 'niveau_etude'],
  diplome: ['niveau_etude', 'domaine', 'annee_diplome', 'etablissement'],
  professionnel: ['domaine', 'poste', 'experience'],
};

/** Champs facultatifs (tous les autres champs du type sont obligatoires). */
export const CHAMPS_FACULTATIFS: Partial<Record<TypeProfil, string[]>> = { diplome: ['etablissement'] };

export interface ProfilResume {
  type_profil?: string | null; pays?: string | null; niveau_etude?: string | null; filiere?: string | null;
  faculte?: string | null; etablissement?: string | null; domaine?: string | null; annee_diplome?: number | null;
  poste?: string | null; experience?: string | null;
}

/**
 * Résumé en une ligne, pour les entreprises et l'admin :
 *   « Master 1 · Informatique · Université Cheikh Anta Diop »
 *   « Master · Finance et comptabilité · diplômé en 2025 »
 *   « Comptable · Finance et comptabilité · 6 à 10 ans d'expérience »
 */
export function resumeProfil(p: ProfilResume | null | undefined): string {
  if (!p) return '';
  const morceaux = (() => {
    switch (p.type_profil) {
      case 'diplome':
        return [p.niveau_etude, p.domaine, p.annee_diplome ? `diplômé en ${p.annee_diplome}` : null];
      case 'professionnel': {
        const exp = EXPERIENCES.find((e) => e.valeur === p.experience)?.libelle;
        return [p.poste, p.domaine, exp ? `${exp} d'expérience` : null];
      }
      default:
        return [p.niveau_etude, p.filiere, p.etablissement];
    }
  })();
  return morceaux.filter(Boolean).join(' · ');
}

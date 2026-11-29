/**
 * Libellés et couleurs des statuts d'offre (calculés par l'API à partir des dates).
 * NB : "en_attente" signifie "pas encore commencée" (et non "en attente de
 * validation" comme l'affichait l'accueil).
 */
export const STATUTS_OFFRE: Record<string, { libelle: string; badge: string; icone: string }> = {
  en_cours:   { libelle: 'En cours', badge: 'badge-statut badge-encours', icone: 'ri-play-circle-line' },
  en_attente: { libelle: 'À venir',  badge: 'badge-statut badge-avenir',  icone: 'ri-calendar-event-line' },
  expire:     { libelle: 'Expirée',  badge: 'badge-statut badge-expire',  icone: 'ri-calendar-close-line' },
};

export function infoStatutOffre(statut: string) {
  return STATUTS_OFFRE[statut] ?? STATUTS_OFFRE['en_attente'];
}

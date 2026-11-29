/** Libellés et couleurs du statut de validation d'un compte entreprise. */
export const STATUTS_ENTREPRISE: Record<string, { libelle: string; badge: string; icone: string }> = {
  en_cours: { libelle: 'À valider', badge: 'badge-statut badge-attente',  icone: 'ri-time-line' },
  valider:  { libelle: 'Validée',   badge: 'badge-statut badge-acceptee', icone: 'ri-checkbox-circle-line' },
  annuler:  { libelle: 'Refusée',   badge: 'badge-statut badge-refusee',  icone: 'ri-close-circle-line' },
};

export function infoStatutEntreprise(statut: string | undefined) {
  return STATUTS_ENTREPRISE[statut ?? 'en_cours'] ?? STATUTS_ENTREPRISE['en_cours'];
}

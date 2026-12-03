import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Point 15 — avis des candidats sur les entreprises */
export type StatutAvis = 'en_attente' | 'publie' | 'refuse';

export interface SaisieAvis {
  note: number;
  criteres: Record<string, number>;
  commentaire: string;
}

/** Avis tel qu'il apparaît sur la page publique de l'entreprise */
export interface AvisPublic {
  id: number;
  note: number;
  criteres: Record<string, number>;
  commentaire: string;
  auteur: string;
  poste: string | null;
  publie_le: string | null;
  reponse: string | null;
  repondu_le: string | null;
}

/** Avis vu par son auteur, dans son dossier */
export interface AvisAuteur {
  id: number;
  note: number;
  criteres: Record<string, number>;
  commentaire: string;
  statut: StatutAvis;
  motif_refus: string | null;
  reponse: string | null;
  cree_le: string | null;
  modere_le: string | null;
}

export interface SyntheseAvis {
  nombre: number;
  moyenne: number | null;
  criteres: Record<string, string>;
  moyennes: Record<string, number | null>;
  liste: AvisPublic[];
}

export interface AvisAdmin extends AvisPublic {
  statut: StatutAvis;
  motif_refus: string | null;
  cree_le: string | null;
  entreprise: { id: number; nom: string };
  ecrit_par: string | null;
}

export const STATUTS_AVIS: Record<StatutAvis, { libelle: string; badge: string; icone: string }> = {
  en_attente: { libelle: 'En attente de vérification', badge: 'text-bg-warning', icone: 'ri-time-line' },
  publie: { libelle: 'Publié', badge: 'text-bg-success', icone: 'ri-check-double-line' },
  refuse: { libelle: 'Non publié', badge: 'text-bg-danger', icone: 'ri-close-circle-line' },
};

@Injectable({ providedIn: 'root' })
export class AvisService {
  private http = inject(HttpClient);
  private api = environment.API_BASE;

  deposer(stageId: number, avis: SaisieAvis): Observable<{ message: string; avis: AvisAuteur }> {
    return this.http.post<{ message: string; avis: AvisAuteur }>(`${this.api}/stages/${stageId}/avis`, avis);
  }

  repondre(avisId: number, reponse: string): Observable<{ message: string; avis: AvisPublic }> {
    return this.http.put<{ message: string; avis: AvisPublic }>(`${this.api}/avis/${avisId}/reponse`, { reponse });
  }

  // ----- Administration
  liste(statut: StatutAvis): Observable<{ avis: AvisAdmin[]; en_attente: number; criteres: Record<string, string> }> {
    return this.http.get<{ avis: AvisAdmin[]; en_attente: number; criteres: Record<string, string> }>(`${this.api}/admin/avis`, { params: { statut } });
  }

  moderer(avisId: number, decision: 'publier' | 'refuser', motif?: string): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.api}/admin/avis/${avisId}`, { decision, ...(motif ? { motif } : {}) });
  }
}

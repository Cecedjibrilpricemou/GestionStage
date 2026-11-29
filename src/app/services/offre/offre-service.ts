import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AddOfferResponse, EntrepriseModel, OffreModel, OffreModels, OffreResponse } from '../../models/offre/offre-model';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';


// creation de notre url de base 


@Injectable({
  providedIn: 'root'
})
export class OffreService {
  private urlbase = environment.API_BASE
  // on injecte le httpclient 
  private httpclient = inject(HttpClient)
  getoffreliste(): Observable<OffreModel[]> {
    return this.httpclient.get<OffreModel[]>(`${this.urlbase}/offre`)
  }
  /**
   * Lot 4 — offres de l'entreprise connectée uniquement, avec le nombre de
   * candidatures reçues (avant, "Mes offres" affichait toutes les offres).
   */
  mesOffres(): Observable<OffreModel[]> {
    return this.httpclient.get<OffreModel[]>(`${this.urlbase}/entreprise/me/offres`);
  }

  /** Candidatures reçues pour une offre précise (entreprise propriétaire). */
  candidaturesDeLOffre(id: number): Observable<{ offre: string; candidatures: any[] }> {
    return this.httpclient.get<{ offre: string; candidatures: any[] }>(`${this.urlbase}/offrescandidature/${id}`);
  }

  //ajouter une offre
  AddOffer(data: OffreModel) {
    return this.httpclient.post(`${this.urlbase}/offre`, data, {
      headers: { 'Content-Type': 'application/json' }
    })
  }
  // supprimer une offre 
  deleteOffre(id: string) {
    return this.httpclient.delete(`${this.urlbase}/offre/${id}`)
  }
  getOffresAccueil(): Observable<OffreModel[]> {
    return this.httpclient.get<OffreModel[]>(`${this.urlbase}/offre`);
  }
  //modification, partial renvoi uniquement les champs modifiable
  updateOffre(id: number, data: Partial<OffreModel>): Observable<{ message: string; offre: OffreModel }> {
    return this.httpclient.put<{ message: string; offre: OffreModel }>(`${this.urlbase}/offre/${id}`, data);
  }
  /**
   * Priorité 2 — page publique d'une offre (/offres/:id), accessible sans
   * compte : c'est le lien partagé sur WhatsApp ou LinkedIn.
   * (Avant : on téléchargeait TOUTE la liste pour y chercher une offre.)
   */
  getOffrePublique(id: number): Observable<OffreModel> {
    return this.httpclient.get<OffreModel>(`${this.urlbase}/public/offres/${id}`);
  }

  /** Priorité 2 — page publique d'une entreprise validée et de ses offres. */
  getEntreprisePublique(id: number): Observable<{ entreprise: EntrepriseModel; offres: OffreModel[] }> {
    return this.httpclient.get<{ entreprise: EntrepriseModel; offres: OffreModel[] }>(`${this.urlbase}/public/entreprises/${id}`);
  }

  getOffreById(id: number): Observable<OffreModel> {
    return this.httpclient.get<OffreModel>(`${this.urlbase}/offre/${id}`);
  }
  // afficher une offre
  afficherOffre(id: number): Observable<OffreResponse> {
    return this.httpclient.get<OffreResponse>(`${this.urlbase}/afficher/offre/${id}`);
  }




}

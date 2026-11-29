import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { EntrepriseModel, ListeEntreprise, mesentreprise } from '../../models/Entreprise/entreprise-model';
import { Observable } from 'rxjs';
import { AuthService } from '../Auth/auth-service';


@Injectable({
  providedIn: 'root'
})
export class EntrepriseService {

  private urlbase = environment.API_BASE
  private httpclient = inject(HttpClient)
  private authservice = inject(AuthService)

  // la methode pour l'inscription d'une entreprise 
  InscriptionEntreprise(data: EntrepriseModel) {
    return this.httpclient.post(`${this.urlbase}/register/entreprise`, data, {
      headers: { 'Content-Type': 'application/json' }
    })
  }

  // recuperation de la liste des entreprises dans la bd
  getEntreprisliste(): Observable<ListeEntreprise> {
    return this.httpclient.get<ListeEntreprise>(`${this.urlbase}/entrepriseliste`)
  }

  //  Validation d'une entreprise
  ValidateEntreprise(id: string): Observable<EntrepriseModel> {
    return this.httpclient.put<EntrepriseModel>(`${this.urlbase}/validerentreprise/${id}`, {},
      { headers: this.authservice.getAuthHeaders() }

    );
  }


  // Annulation/refus d'une entreprise
  CancelEntreprise(id: string): Observable<EntrepriseModel> {
    return this.httpclient.put<EntrepriseModel>(`${this.urlbase}/refuserentreprise/${id}`, {},
      { headers: this.authservice.getAuthHeaders() }
    );
  }
  // nombre d'entreprise
  EntrepriseNumber(): Observable<{ nombre_entreprises: number }> {
    return this.httpclient.get<{ nombre_entreprises: number }>(`${this.urlbase}/nombre-entreprises`);
  }

  nombreoffre() {
    return this.httpclient.get(`${this.urlbase}/entreprise/me/offres/count`, {
      headers: this.authservice.getAuthHeaders()
    });
  }
  nombreCandidature() {
    return this.httpclient.get(`${this.urlbase}/entreprise/me/candidatures/count`, {
      headers: this.authservice.getAuthHeaders()
    });
  }
  nombreCandidatureValidee() {
    return this.httpclient.get(`${this.urlbase}/entreprise/me/candidatures/validees/count`, {
      headers: this.authservice.getAuthHeaders()
    });
  }
  nombreCandidatureRefusee() {
    return this.httpclient.get(`${this.urlbase}/entreprise/me/candidatures/refusees/count`, {
      headers: this.authservice.getAuthHeaders()
    });
  }



}

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { EntrepriseModel } from '../../models/Entreprise/entreprise-model';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class Entrepriseservice {
  private http = inject(HttpClient);
  private urlbase = environment.API_BASE;

  getParametreEntreprise(): Observable<EntrepriseModel> {
    return this.http.get<EntrepriseModel>(`${this.urlbase}/entreprise/parame`);
  }
  updateEntreprise(data: Partial<EntrepriseModel>): Observable<any> {
    return this.http.post(`${this.urlbase}/entreprise/parametre`, data);
  }

}

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { EtudiantModel } from '../../models/Etudiant/etudiant-model';
import { UserList, UserModels } from '../../models/user/user-model';
import { Observable } from 'rxjs';
import { CandidatureModel } from '../../models/candidature/candidature-model';

@Injectable({
  providedIn: 'root'
})
export class EtudiantService {
  private httpclient = inject(HttpClient)
  private apiurl = environment.API_BASE

  InscriptionEtudiant(data: EtudiantModel) {
    return this.httpclient.post(`${this.apiurl}/register/etudiant`, data, {
      headers: { 'Content-Type': 'application/json' }
    })
  }
  /** Universités et écoles déjà saisies par les membres (saisie libre, toute l'Afrique). */
  suggestionsEtablissements(q: string, pays: string | null): Observable<{ etablissements: string[] }> {
    const params: Record<string, string> = { q };
    if (pays) params['pays'] = pays;
    return this.httpclient.get<{ etablissements: string[] }>(`${this.apiurl}/public/etablissements`, { params });
  }

  getstudentlist(): Observable<UserList> {
    return this.httpclient.get<UserList>(`${this.apiurl}/etudiantliste`)
  }
  // nombre des etudiants
  getetudiantnombre(): Observable<{ nombre_etudiants: number }> {
    return this.httpclient.get<{ nombre_etudiants: number }>(`${this.apiurl}/nombre-etudiants`);
  }
}

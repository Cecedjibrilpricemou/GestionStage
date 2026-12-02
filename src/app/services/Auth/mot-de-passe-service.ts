import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DemandeReinitialisation {
  message: string;
  challenge: string;
  email_masque: string;
  expire_dans: number;
  renvoi_dans: number;
}

/**
 * Mot de passe oublié (API : /mot-de-passe/*) :
 *   demander(email) -> code à 6 chiffres envoyé par email
 *   verifier(challenge, code) -> jeton valable 15 min
 *   reinitialiser(jeton, mot de passe + confirmation)
 */
@Injectable({ providedIn: 'root' })
export class MotDePasseService {
  private http = inject(HttpClient);
  private url = `${environment.API_BASE}/mot-de-passe`;

  demander(email: string): Observable<DemandeReinitialisation> {
    return this.http.post<DemandeReinitialisation>(`${this.url}/oublie`, { email });
  }

  verifier(challenge: string, code: string): Observable<{ message: string; jeton: string; expire_dans: number }> {
    return this.http.post<{ message: string; jeton: string; expire_dans: number }>(`${this.url}/verifier`, { challenge, code });
  }

  renvoyer(challenge: string): Observable<{ message: string; expire_dans: number; renvoi_dans: number }> {
    return this.http.post<{ message: string; expire_dans: number; renvoi_dans: number }>(`${this.url}/renvoyer`, { challenge });
  }

  reinitialiser(jeton: string, password: string, password_confirmation: string): Observable<{ message: string; email: string; espace: string }> {
    return this.http.post<{ message: string; email: string; espace: string }>(`${this.url}/reinitialiser`, { jeton, password, password_confirmation });
  }
}

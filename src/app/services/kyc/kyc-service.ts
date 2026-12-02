import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DemandeOtp } from '../../models/user/user-model';
import { DocumentKyc, DossierKyc, InscriptionEntreprise } from '../../models/kyc/kyc-model';

/** KYC entreprise : inscription, "Mon dossier" (entreprise) et examen (admin). Le jeton est ajouté par l'intercepteur. */
@Injectable({ providedIn: 'root' })
export class KycService {
  private http = inject(HttpClient);
  private api = environment.API_BASE;

  /** Inscription : renvoie un code à 6 chiffres à saisir (vérification de l'email). */
  inscrire(donnees: InscriptionEntreprise): Observable<DemandeOtp & { message: string }> {
    return this.http.post<DemandeOtp & { message: string }>(`${this.api}/register/entreprise`, donnees);
  }

  // ---------- Espace entreprise ----------
  monDossier(): Observable<DossierKyc> {
    return this.http.get<DossierKyc>(`${this.api}/pro/dossier`);
  }
  modifier(champs: Partial<InscriptionEntreprise>): Observable<{ message: string; dossier: DossierKyc }> {
    return this.http.put<{ message: string; dossier: DossierKyc }>(`${this.api}/pro/dossier`, champs);
  }
  deposer(type: string, fichier: File): Observable<{ message: string; document: DocumentKyc }> {
    const fd = new FormData();
    fd.append('fichier', fichier);
    return this.http.post<{ message: string; document: DocumentKyc }>(`${this.api}/pro/dossier/documents/${type}`, fd);
  }
  retirer(type: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.api}/pro/dossier/documents/${type}`);
  }
  maPiece(type: string): Observable<Blob> {
    return this.http.get(`${this.api}/pro/dossier/documents/${type}`, { responseType: 'blob' });
  }
  soumettre(): Observable<{ message: string; dossier: DossierKyc }> {
    return this.http.post<{ message: string; dossier: DossierKyc }>(`${this.api}/pro/dossier/soumettre`, {});
  }

  // ---------- Back-office ----------
  dossierAdmin(userId: string | number): Observable<DossierKyc> {
    return this.http.get<DossierKyc>(`${this.api}/admin/entreprises/${userId}/dossier`);
  }
  pieceAdmin(userId: string | number, type: string): Observable<Blob> {
    return this.http.get(`${this.api}/admin/entreprises/${userId}/documents/${type}`, { responseType: 'blob' });
  }
  verifierPiece(userId: string | number, type: string, statut: 'conforme' | 'non_conforme', commentaire: string | null): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.api}/admin/entreprises/${userId}/documents/${type}`, { statut, commentaire });
  }
  demanderComplements(userId: string | number, message: string | null): Observable<{ message: string; email_envoye: boolean }> {
    return this.http.post<{ message: string; email_envoye: boolean }>(`${this.api}/admin/entreprises/${userId}/completer`, { message });
  }
}

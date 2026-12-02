import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { UserService } from '../../services/user/user-service';
import { CandidatureService } from '../../services/candidature/candidature-service';
import { AuthService } from '../../services/Auth/auth-service';
import { CandidatureModel } from '../../models/candidature/candidature-model';
import { ProfilUtilisateur } from '../../models/user/user-model';
import { estEnCours, infoStatut } from '../../shared/statut-candidature';
import { OffreService } from '../../services/offre/offre-service';
import { OffreModel } from '../../models/offre/offre-model';
import { infoTypeOffre, libelleTypeProfil } from '../../shared/type-offre';
import { recommanderOffres } from '../../shared/recommandations';

/**
 * Tableau de bord de l'étudiant.
 * Lot 3 : remplace les données écrites en dur ("Djibril Pricemou",
 * candidatures fictives) par le vrai profil et les vraies candidatures.
 * Priorité 2 : offres recommandées selon le profil (type, ville,
 * compétences), rappel du CV à enregistrer, profil enrichi.
 */
import { LieuOffrePipe } from '../../shared/lieu-offre';
@Component({
  selector: 'app-tableau-etudiant',
  imports: [RouterLink, DatePipe, LieuOffrePipe],
  templateUrl: './tableau-etudiant.html',
  styleUrl: './tableau-etudiant.css'
})
export class TableauEtudiant implements OnInit {
  private userService = inject(UserService);
  private candidatureService = inject(CandidatureService);
  private offreService = inject(OffreService);
  readonly session = inject(AuthService).session;

  readonly chargement = signal(true);
  readonly profil = signal<Partial<ProfilUtilisateur> | null>(null);
  readonly candidatures = signal<CandidatureModel[]>([]);
  readonly infoStatut = infoStatut;
  readonly infoTypeOffre = infoTypeOffre;
  readonly libelleTypeProfil = libelleTypeProfil;
  readonly offres = signal<OffreModel[]>([]);

  /** Offres conseillées (hors offres expirées et déjà postulées) */
  readonly recommandations = computed(() =>
    recommanderOffres(this.offres(), this.profil(), new Set(this.candidatures().map((c) => Number(c.offre_id))))
  );

  /** Compteurs par statut */
  readonly stats = computed(() => {
    const liste = this.candidatures();
    return {
      total: liste.length,
      // Priorité 2 : "en cours" = envoyée, consultée ou en entretien
      en_attente: liste.filter((c) => estEnCours(c.status)).length,
      acceptee: liste.filter((c) => c.status === 'acceptee').length,
      refusee: liste.filter((c) => c.status === 'refusee').length,
    };
  });

  /** Les 5 candidatures les plus récentes (l'API les renvoie déjà triées) */
  readonly recentes = computed(() => this.candidatures().slice(0, 5));

  /** Le profil est considéré complet si les champs obligatoires sont remplis */
  readonly profilComplet = computed(() => {
    const p = this.profil();
    // Priorité 2 : un professionnel n'a pas forcément de parcours scolaire à renseigner
    const parcours = (p as any)?.type_profil === 'professionnel' || !!(p?.filiere && p?.etablissement && p?.niveau_etude);
    return !!(p?.nom && p?.prenom && parcours);
  });

  readonly formation = computed(() => [this.profil()?.niveau_etude, this.profil()?.filiere].filter(Boolean).join(' · '));

  readonly nomAffiche = computed(() => {
    const p = this.profil();
    return p?.prenom ? `${p.prenom} ${p.nom ?? ''}`.trim() : null;
  });

  ngOnInit(): void {
    // Les deux appels partent en parallèle ; une erreur sur l'un n'empêche pas l'autre
    forkJoin({
      profil: this.userService.getProfil().pipe(catchError(() => of(null))),
      candidatures: this.candidatureService.mesCandidatures().pipe(catchError(() => of([] as CandidatureModel[]))),
      offres: this.offreService.getoffreliste().pipe(catchError(() => of([] as OffreModel[]))),
    }).subscribe(({ profil, candidatures, offres }) => {
      this.profil.set(profil);
      this.candidatures.set(candidatures);
      this.offres.set(offres);
      this.chargement.set(false);
    });
  }
}

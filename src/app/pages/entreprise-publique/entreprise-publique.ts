import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { OffreService } from '../../services/offre/offre-service';
import { ParametresService } from '../../services/parametres/parametres-service';
import { EntrepriseModel, OffreModel } from '../../models/offre/offre-model';
import { infoStatutOffre } from '../../shared/statut-offre';
import { infoTypeOffre } from '../../shared/type-offre';
import { EntetePublique } from '../../shared/entete-publique/entete-publique';
import { LieuOffrePipe } from '../../shared/lieu-offre';

/**
 * Priorité 2 — page PUBLIQUE d'une entreprise : /entreprises/:id
 * Présentation, réseaux et offres de l'entreprise (validée par l'admin).
 * Elle rassure le candidat : il sait chez qui il postule.
 */
@Component({
  selector: 'app-entreprise-publique',
  imports: [RouterLink, DatePipe, EntetePublique, LieuOffrePipe],
  templateUrl: './entreprise-publique.html',
  styleUrl: './entreprise-publique.css',
})
export class EntreprisePublique implements OnInit {
  private route = inject(ActivatedRoute);
  private offreService = inject(OffreService);
  private titre = inject(Title);
  private parametres = inject(ParametresService);

  readonly infoStatutOffre = infoStatutOffre;
  readonly infoTypeOffre = infoTypeOffre;

  readonly entreprise = signal<EntrepriseModel | null>(null);
  readonly offres = signal<OffreModel[]>([]);
  readonly chargement = signal(true);
  readonly introuvable = signal(false);
  readonly nbOuvertes = computed(() => this.offres().filter((o) => o.statut !== 'expire').length);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.offreService.getEntreprisePublique(id).subscribe({
      next: ({ entreprise, offres }) => {
        this.entreprise.set(entreprise);
        this.offres.set(offres);
        this.chargement.set(false);
        this.titre.setTitle(`${entreprise.nom_entreprise} | ${this.parametres.p().nom_plateforme}`);
      },
      error: () => {
        this.introuvable.set(true);
        this.chargement.set(false);
      },
    });
  }
}

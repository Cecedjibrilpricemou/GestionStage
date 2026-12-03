import { TPipe } from '../../shared/preferences/traduction';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { KycService } from '../../services/kyc/kyc-service';
import { AuthService } from '../../services/Auth/auth-service';
import { NotificationService } from '../../services/notification/notification-service';
import {
  ACTIONS_KYC, DossierKyc, FORMES_JURIDIQUES, identifiantsRequis, LIBELLES_CHAMPS, PieceKyc, STATUTS_PIECE, tailleLisible,
} from '../../models/kyc/kyc-model';
import { ETAPES_DOSSIER, etapeDuStatut, ouvrirFichier } from '../../shared/kyc/kyc-commun';
import { PAYS } from '../../shared/profil-candidat';

const TELEPHONE = /^\+?[0-9 ]{8,20}$/;
const IDENTIFIANT = /^[A-Za-z0-9][A-Za-z0-9./\- ]{3,58}$/;
const TYPES_ACCEPTES = ['application/pdf', 'image/jpeg', 'image/png'];

import { MesDonnees } from '../../shared/mes-donnees/mes-donnees';

/**
 * KYC — "Mon dossier" (espace entreprise).
 * Avant la validation, c'est la seule page accessible : l'entreprise y
 * complète ses informations légales, dépose ses pièces (PDF, JPG ou PNG,
 * 5 Mo max) et soumet son dossier. Elle y suit ensuite l'examen : pièces
 * conformes / à remplacer, compléments demandés, décision et historique.
 */
@Component({
  selector: 'app-dossier-entreprise',
  imports: [TPipe, DatePipe, ReactiveFormsModule, MesDonnees],
  templateUrl: './dossier-entreprise.html',
  styleUrl: '../../shared/kyc/kyc.css',
})
export class DossierEntreprise implements OnInit {
  private kyc = inject(KycService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private notifications = inject(NotificationService);
  private fb = inject(FormBuilder);

  readonly ETAPES = ETAPES_DOSSIER;
  readonly FORMES = FORMES_JURIDIQUES;
  readonly PAYS = PAYS;
  readonly ACTIONS = ACTIONS_KYC;
  readonly STATUTS_PIECE = STATUTS_PIECE;
  readonly taille = tailleLisible;

  readonly dossier = signal<DossierKyc | null>(null);
  readonly chargement = signal(true);
  readonly erreurChargement = signal(false);
  /** Type de pièce en cours d'envoi */
  readonly envoi = signal<string | null>(null);
  readonly soumission = signal(false);
  readonly edition = signal(false);
  readonly enregistrement = signal(false);
  readonly erreurInfos = signal<string | null>(null);

  readonly statut = computed(() => this.dossier()?.entreprise.statut ?? 'brouillon');
  readonly etape = computed(() => etapeDuStatut(this.statut()));
  readonly formeLibelle = computed(() => FORMES_JURIDIQUES.find((f) => f.code === this.dossier()?.entreprise.forme_juridique)?.libelle ?? '—');
  readonly piecesManquantes = computed(() =>
    (this.dossier()?.pieces ?? []).filter((p) => p.obligatoire && !p.document).map((p) => p.libelle));
  readonly champsManquants = computed(() =>
    (this.dossier()?.champs_manquants ?? []).map((c) => LIBELLES_CHAMPS[c] ?? c));
  readonly piecesARemplacer = computed(() =>
    (this.dossier()?.pieces ?? []).filter((p) => p.document?.statut === 'non_conforme').length);
  readonly pret = computed(() => !this.piecesManquantes().length && !this.champsManquants().length);

  readonly form = this.fb.nonNullable.group({
    nom_entreprise: ['', [Validators.required, Validators.maxLength(255)]],
    forme_juridique: ['', Validators.required],
    secteur_activite: ['', Validators.required],
    localisation: ['', Validators.required],
    pays: ['', Validators.required],
    adresse_siege: ['', Validators.required],
    contact: ['', [Validators.required, Validators.pattern(TELEPHONE)]],
    site_web: ['', Validators.pattern(/^https?:\/\/.+\..+/)],
    rccm: ['', Validators.pattern(IDENTIFIANT)],
    nif: ['', Validators.pattern(IDENTIFIANT)],
    numero_agrement: ['', Validators.pattern(IDENTIFIANT)],
    resp_prenom: ['', Validators.required],
    resp_nom: ['', Validators.required],
    resp_fonction: ['', Validators.required],
    resp_email: ['', [Validators.required, Validators.email]],
    resp_telephone: ['', [Validators.required, Validators.pattern(TELEPHONE)]],
    resp_representant_legal: [true],
  });
  readonly formeEditee = signal('');
  readonly requis = computed(() => identifiantsRequis(this.formeEditee()));

  ngOnInit(): void {
    this.charger();
    this.form.controls.forme_juridique.valueChanges.subscribe((f) => this.formeEditee.set(f));
  }

  charger(): void {
    this.chargement.set(true);
    this.erreurChargement.set(false);
    this.kyc.monDossier().subscribe({
      next: (d) => this.recevoir(d),
      error: () => { this.chargement.set(false); this.erreurChargement.set(true); },
    });
  }

  private recevoir(d: DossierKyc): void {
    this.dossier.set(d);
    this.chargement.set(false);
    // Le statut affiché dans le menu suit celui du dossier (ex. validé entre-temps)
    this.auth.majStatutEntreprise(d.entreprise.statut);
  }

  allerAuTableauDeBord(): void {
    this.router.navigate(['/entreprisedashboard/dashboard']);
  }

  // ---------- Pièces ----------
  deposer(piece: PieceKyc, evenement: Event): void {
    const champ = evenement.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    champ.value = ''; // permet de redéposer le même fichier
    if (!fichier) return;
    if (!TYPES_ACCEPTES.includes(fichier.type)) {
      this.notifications.erreur('Format non accepté : PDF, JPG ou PNG uniquement.');
      return;
    }
    if (fichier.size > 5 * 1024 * 1024) {
      this.notifications.erreur('Le fichier ne doit pas dépasser 5 Mo.');
      return;
    }
    this.envoi.set(piece.type);
    this.kyc.deposer(piece.type, fichier).subscribe({
      next: () => { this.envoi.set(null); this.notifications.succes(`${piece.libelle} : pièce enregistrée.`); this.recharger(); },
      error: (err) => { this.envoi.set(null); this.notifications.erreur(this.messageErreur(err, "L'envoi a échoué.")); },
    });
  }

  retirer(piece: PieceKyc): void {
    this.envoi.set(piece.type);
    this.kyc.retirer(piece.type).subscribe({
      next: () => { this.envoi.set(null); this.recharger(); },
      error: (err) => { this.envoi.set(null); this.notifications.erreur(this.messageErreur(err, 'Impossible de retirer la pièce.')); },
    });
  }

  voir(piece: PieceKyc): void {
    this.kyc.maPiece(piece.type).subscribe({
      next: (f) => ouvrirFichier(f),
      error: () => this.notifications.erreur("Impossible d'ouvrir la pièce."),
    });
  }

  private recharger(): void {
    this.kyc.monDossier().subscribe((d) => this.recevoir(d));
  }

  // ---------- Informations ----------
  modifier(): void {
    const e = this.dossier()!.entreprise;
    this.form.reset({
      nom_entreprise: e.nom_entreprise ?? '', forme_juridique: e.forme_juridique ?? '', secteur_activite: e.secteur_activite ?? '',
      localisation: e.localisation ?? '', pays: e.pays ?? '', adresse_siege: e.adresse_siege ?? '', contact: e.contact ?? '', site_web: e.site_web ?? '',
      rccm: e.rccm ?? '', nif: e.nif ?? '', numero_agrement: e.numero_agrement ?? '', resp_prenom: e.resp_prenom ?? '',
      resp_nom: e.resp_nom ?? '', resp_fonction: e.resp_fonction ?? '', resp_email: e.resp_email ?? '',
      resp_telephone: e.resp_telephone ?? '', resp_representant_legal: e.resp_representant_legal ?? true,
    });
    this.formeEditee.set(e.forme_juridique ?? '');
    this.erreurInfos.set(null);
    this.edition.set(true);
  }

  invalide(nom: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[nom];
    return c.touched && c.invalid;
  }

  enregistrer(): void {
    this.form.markAllAsTouched();
    const r = this.requis();
    const v = this.form.getRawValue();
    const manque = (r.rccm && !v.rccm.trim()) || (r.nif && !v.nif.trim()) || (r.agrement && !v.numero_agrement.trim());
    if (this.form.invalid || manque) {
      this.erreurInfos.set(manque ? 'Renseignez les identifiants légaux demandés pour cette forme juridique.' : 'Corrigez les champs en rouge.');
      return;
    }
    const vide = (s: string) => (s.trim() === '' ? null : s.trim());
    this.enregistrement.set(true);
    this.kyc.modifier({
      ...v, site_web: vide(v.site_web), rccm: vide(v.rccm),
      nif: vide(v.nif), numero_agrement: r.agrement ? vide(v.numero_agrement) : null,
    }).subscribe({
      next: (rep) => { this.enregistrement.set(false); this.edition.set(false); this.recevoir(rep.dossier); this.notifications.succes(rep.message); },
      error: (err) => { this.enregistrement.set(false); this.erreurInfos.set(this.messageErreur(err, "L'enregistrement a échoué.")); },
    });
  }

  // ---------- Soumission ----------
  soumettre(): void {
    if (!this.pret() || this.soumission()) return;
    this.soumission.set(true);
    this.kyc.soumettre().subscribe({
      next: (rep) => { this.soumission.set(false); this.recevoir(rep.dossier); this.notifications.succes(rep.message); window.scrollTo({ top: 0, behavior: 'smooth' }); },
      error: (err) => { this.soumission.set(false); this.notifications.erreur(this.messageErreur(err, "L'envoi du dossier a échoué.")); },
    });
  }

  private messageErreur(err: any, defaut: string): string {
    const erreurs = err?.error?.errors as Record<string, string[]> | undefined;
    return erreurs ? Object.values(erreurs)[0]?.[0] ?? defaut : err?.error?.message ?? defaut;
  }
}

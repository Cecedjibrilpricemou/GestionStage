import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DossierStage as Dossier, STATUTS_STAGE, StageService } from '../../services/stage/stage-service';
import { NotificationService } from '../../services/notification/notification-service';
import { enregistrerFichier } from '../../services/candidature/candidature-service';
import { messageErreurApi } from '../../shared/statut-candidature';
import { infoTypeOffre } from '../../shared/type-offre';
import { DEVISES, libelleDevise } from '../../shared/lieu-offre';

const LIBELLES_CHAMPS: Record<string, string> = {
  date_debut: 'date de début', date_fin: 'date de fin', lieu: 'lieu', missions: 'missions', tuteur_nom: 'nom du tuteur', tuteur_email: 'email du tuteur',
};

/**
 * Point 5 — dossier de stage (stagiaire et entreprise, même écran).
 *  1. Convention : l'entreprise la complète, puis chacun la valide.
 *  2. Suivi : le stagiaire écrit ses points d'étape, le tuteur les commente.
 *  3. Évaluation : l'entreprise note le stage, l'attestation (avec code) devient disponible.
 */
@Component({
  selector: 'app-dossier-stage',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './dossier-stage.html',
  styleUrl: './dossier-stage.css',
})
export class DossierStage implements OnInit {
  private route = inject(ActivatedRoute);
  private stageService = inject(StageService);
  private notifications = inject(NotificationService);
  private fb = inject(FormBuilder);

  readonly statuts = STATUTS_STAGE;
  readonly infoTypeOffre = infoTypeOffre;
  readonly DEVISES = DEVISES;
  readonly libelleDevise = libelleDevise;
  readonly aujourdhui = new Date().toISOString().slice(0, 10);

  readonly chargement = signal(true);
  readonly introuvable = signal(false);
  readonly dossier = signal<Dossier | null>(null);
  readonly enCours = signal<string | null>(null); // action en cours (bouton avec indicateur)
  readonly confirmationLue = signal(false);
  readonly annulationOuverte = signal(false);
  readonly commentaires = signal<Partial<Record<number, string>>>({});

  readonly entreprise = computed(() => this.dossier()?.role === 'entreprise');
  readonly nomStagiaire = computed(() => {
    const s = this.dossier()?.stagiaire;
    return `${s?.prenom ?? ''} ${s?.nom ?? ''}`.trim() || 'Le stagiaire';
  });
  readonly manquants = computed(() => (this.dossier()?.champs_manquants ?? []).map((c) => LIBELLES_CHAMPS[c] ?? c));
  /** Frise : convention -> stage -> évaluation */
  readonly etapes = computed(() => {
    const st = this.dossier()?.statut;
    const pos = st === 'convention' ? 0 : st === 'en_cours' ? 1 : st === 'evalue' ? 3 : -1;
    return [
      { libelle: 'Convention', icone: 'ri-file-text-line' },
      { libelle: 'Stage et suivi', icone: 'ri-route-line' },
      { libelle: 'Évaluation et attestation', icone: 'ri-award-line' },
    ].map((e, i) => ({ ...e, etat: pos === -1 ? 'avenir' : i < pos ? 'fait' : i === pos ? 'actuel' : 'avenir' }));
  });
  readonly moyenne = computed(() => {
    const notes = Object.values(this.dossier()?.evaluation?.notes ?? {});
    return notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : null;
  });

  readonly conventionForm: FormGroup = this.fb.group({
    date_debut: ['', Validators.required],
    date_fin: ['', Validators.required],
    lieu: ['', [Validators.required, Validators.maxLength(150)]],
    horaires: ['', Validators.maxLength(150)],
    gratification: [null as number | null, [Validators.min(0)]],
    devise: [''],
    missions: ['', [Validators.required, Validators.maxLength(3000)]],
    tuteur_nom: ['', [Validators.required, Validators.maxLength(150)]],
    tuteur_fonction: ['', Validators.maxLength(150)],
    tuteur_email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    tuteur_telephone: ['', Validators.maxLength(30)],
  });
  readonly signataire = this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(150)]);
  readonly suiviForm = this.fb.nonNullable.group({
    titre: ['', [Validators.required, Validators.maxLength(100)]],
    contenu: ['', [Validators.required, Validators.maxLength(3000)]],
  });
  readonly evaluationForm: FormGroup = this.fb.group({
    date_fin_effective: ['', Validators.required],
    notes: this.fb.group({}),
    appreciation: ['', [Validators.required, Validators.maxLength(1500)]],
    recommande: [null as boolean | null, Validators.required],
  });
  readonly motif = this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(500)]);

  private id = 0;

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.stageService.lire(this.id).subscribe({
      next: (d) => { this.appliquer(d); this.chargement.set(false); },
      error: () => { this.introuvable.set(true); this.chargement.set(false); },
    });
  }

  libelleNote(n: number | undefined): string {
    return n ? this.dossier()?.notes[String(n)] ?? '' : '';
  }

  nombre(v: string | number | null): number {
    return Number(v ?? 0);
  }

  criteres(): [string, string][] {
    return Object.entries(this.dossier()?.criteres ?? {});
  }

  invalide(form: FormGroup, champ: string): boolean {
    const c = form.get(champ);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  // ------------------------------------------------------------ convention

  enregistrerConvention(): void {
    if (this.conventionForm.invalid) {
      this.conventionForm.markAllAsTouched();
      this.notifications.avertissement('Vérifiez les champs signalés en rouge.');
      return;
    }
    const v = this.conventionForm.getRawValue();
    const texte = (t: string | null) => (t ?? '').trim() || null;
    const montant = v.gratification === null || v.gratification === '' ? null : Number(v.gratification);
    this.action('convention', this.stageService.enregistrerConvention(this.id, {
      ...v, horaires: texte(v.horaires), tuteur_fonction: texte(v.tuteur_fonction), tuteur_telephone: texte(v.tuteur_telephone),
      gratification: montant, devise: montant ? v.devise || null : null,
    }));
  }

  validerConvention(): void {
    if (this.entreprise()) {
      if (this.conventionForm.dirty) {
        this.notifications.avertissement('Enregistrez d’abord vos modifications de la convention.');
        return;
      }
      if (this.signataire.invalid) {
        this.signataire.markAsTouched();
        return;
      }
    }
    this.action('valider', this.stageService.validerConvention(this.id, this.entreprise() ? this.signataire.value.trim() : undefined));
  }

  telechargerConvention(): void {
    this.enCours.set('pdf-convention');
    this.stageService.conventionPdf(this.id).subscribe({
      next: (b) => { this.enCours.set(null); enregistrerFichier(b, `convention-de-stage-${this.id}.pdf`); },
      error: (e) => { this.enCours.set(null); this.notifications.erreur(messageErreurApi(e, 'La convention n’a pas pu être créée.')); },
    });
  }

  // ------------------------------------------------------------ suivi

  ajouterSuivi(): void {
    if (this.suiviForm.invalid) {
      this.suiviForm.markAllAsTouched();
      return;
    }
    const { titre, contenu } = this.suiviForm.getRawValue();
    this.action('suivi', this.stageService.ajouterSuivi(this.id, titre.trim(), contenu.trim()), () => this.suiviForm.reset());
  }

  saisirCommentaire(suivi: number, texte: string): void {
    this.commentaires.update((c) => ({ ...c, [suivi]: texte }));
  }

  commenter(suivi: number): void {
    const texte = (this.commentaires()[suivi] ?? '').trim();
    if (!texte) return;
    this.action(`commentaire-${suivi}`, this.stageService.commenter(this.id, suivi, texte),
      () => this.commentaires.update((c) => { const { [suivi]: _, ...reste } = c; return reste; }));
  }

  // ------------------------------------------------------------ évaluation

  evaluer(): void {
    if (this.evaluationForm.invalid) {
      this.evaluationForm.markAllAsTouched();
      this.notifications.avertissement('Notez chaque critère et écrivez une appréciation.');
      return;
    }
    const v = this.evaluationForm.getRawValue();
    this.action('evaluation', this.stageService.evaluer(this.id, {
      date_fin_effective: v.date_fin_effective, notes: v.notes, appreciation: v.appreciation.trim(), recommande: !!v.recommande,
    }));
  }

  telechargerAttestation(): void {
    this.enCours.set('pdf-attestation');
    this.stageService.attestationPdf(this.id).subscribe({
      next: (b) => { this.enCours.set(null); enregistrerFichier(b, `attestation-de-stage-${this.id}.pdf`); },
      error: (e) => { this.enCours.set(null); this.notifications.erreur(messageErreurApi(e, 'L’attestation n’a pas pu être créée.')); },
    });
  }

  lienVerification(): string {
    return `/verifier/${this.dossier()?.attestation_code ?? ''}`;
  }

  // ------------------------------------------------------------ annulation

  annuler(): void {
    if (this.motif.invalid) {
      this.motif.markAsTouched();
      return;
    }
    this.action('annuler', this.stageService.annuler(this.id, this.motif.value.trim()), () => this.annulationOuverte.set(false));
  }

  // ------------------------------------------------------------

  /** Exécute un appel, affiche le message de l'API et met le dossier à jour */
  private action(cle: string, appel: ReturnType<StageService['validerConvention']>, apres?: () => void): void {
    this.enCours.set(cle);
    appel.subscribe({
      next: (r) => {
        this.enCours.set(null);
        this.appliquer(r.stage);
        apres?.();
        this.notifications.succes(r.message);
      },
      error: (e) => {
        this.enCours.set(null);
        this.notifications.erreur(messageErreurApi(e, 'L’action n’a pas pu être enregistrée.'));
      },
    });
  }

  private appliquer(d: Dossier): void {
    this.dossier.set(d);
    const c = d.convention;
    this.conventionForm.reset({
      ...c,
      horaires: c.horaires ?? '', tuteur_fonction: c.tuteur_fonction ?? '', tuteur_telephone: c.tuteur_telephone ?? '',
      tuteur_nom: c.tuteur_nom ?? '', tuteur_email: c.tuteur_email ?? '', lieu: c.lieu ?? '', missions: c.missions ?? '',
      gratification: c.gratification === null ? null : Number(c.gratification), devise: c.devise ?? '',
    });
    if (d.role === 'entreprise' && d.statut === 'convention') this.conventionForm.enable();
    else this.conventionForm.disable();

    // Grille d'évaluation : un contrôle par critère ; fin réelle proposée = fin prévue (ou aujourd'hui si plus tôt)
    const notes = this.evaluationForm.get('notes') as FormGroup;
    for (const cle of Object.keys(d.criteres)) {
      if (!notes.contains(cle)) notes.addControl(cle, this.fb.control<number | null>(null, Validators.required));
    }
    if (!this.evaluationForm.get('date_fin_effective')!.value) {
      const fin = d.convention.date_fin ?? this.aujourdhui;
      this.evaluationForm.patchValue({ date_fin_effective: fin < this.aujourdhui ? fin : this.aujourdhui });
    }
  }
}

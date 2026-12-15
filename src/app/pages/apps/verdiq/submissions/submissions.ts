import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { AdminApi } from '../../../../core/services/verdiq/admin-api';
import {
  Extraction, Submission, SubmissionAnalysis, SubmissionList, SubmissionStatus,
} from '../../../../core/models/verdiq/submission.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { ToastService } from '../../../../core/services/toast.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { Modal } from '../../../../shared/components/modal/modal';
import { avatarColor, initials } from '../../../../shared/utils/avatar';
import { emailName, matchesQuery, pageOf } from '../../../../shared/utils/client-list';
import { MODERATION_STATUS_LABELS, moderationTone } from '../../../../core/models/verdiq/moderation';

type StatusFilter = SubmissionStatus | 'all';

/** The AI reading as editable form fields (lists as comma/line separated text). */
interface ReadingForm {
  ingredients: string;
  insCodes: string;
  allergens: string;
  hasAddedSugar: boolean;
  hasAddedSalt: boolean;
  addedSugarEnergyPercent: string;
  sodiumMgPer100: string;
}

const toForm = (e: Extraction): ReadingForm => ({
  ingredients: e.ingredients.join('\n'),
  insCodes: e.insCodes.join(', '),
  allergens: e.allergens.join(', '),
  hasAddedSugar: e.hasAddedSugar,
  hasAddedSalt: e.hasAddedSalt,
  addedSugarEnergyPercent: e.addedSugarEnergyPercent === null ? '' : String(e.addedSugarEnergyPercent),
  sodiumMgPer100: e.sodiumMgPer100 === null ? '' : String(e.sodiumMgPer100),
});

const list = (s: string, sep: RegExp) => s.split(sep).map((x) => x.trim()).filter(Boolean);
const num = (s: string) => (s.trim() === '' || Number.isNaN(Number(s)) ? null : Number(s));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Submissions moderation queue. Approve → creates/updates a real product (then
// scoreable); reject → records a reason. Both audit-logged server-side.
// The backend returns up to 200 rows per status, so search and paging are client-side.
@Component({
  selector: 'app-submissions',
  imports: [
    DatePipe, DecimalPipe, FormsModule, EmptyStateComponent, SkeletonComponent, PageHeaderComponent,
    IconComponent, PaginationComponent, Modal,
  ],
  templateUrl: './submissions.html',
})
export class Submissions {
  private api = inject(AdminApi);
  private readonly toast = inject(ToastService);
  private readonly perms = inject(PermissionService);

  readonly data = signal<SubmissionList | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly status = signal<StatusFilter>('pending');
  readonly query = signal('');
  readonly page = signal(1);
  readonly pageSize = 20;

  readonly statusOptions: { value: StatusFilter; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'all', label: 'All statuses' },
  ];

  readonly filtered = computed(() => {
    const q = this.query();
    return (this.data()?.rows ?? []).filter((s) =>
      matchesQuery(q, s.name, s.brand, s.barcode, s.category, s.submitter_email),
    );
  });
  readonly rows = computed(() => pageOf(this.filtered(), this.page(), this.pageSize));

  // Review panel
  readonly selected = signal<Submission | null>(null);
  reviewNote = '';
  readonly busy = signal(false);
  readonly canReview = computed(() => this.perms.can('verdiq', 'submissions', 'edit'));

  readonly initials = (email: string | null) => initials(emailName(email) || '?');
  readonly avatarColor = avatarColor;
  readonly tone = moderationTone;
  readonly statusLabel = (s: SubmissionStatus) => MODERATION_STATUS_LABELS[s];
  private searchTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getSubmissions(this.status()).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load submissions.');
        this.loading.set(false);
      },
    });
  }

  setStatus(v: string): void {
    this.status.set(v as StatusFilter);
    this.page.set(1);
    this.load();
  }

  onSearch(v: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.query.set(v);
      this.page.set(1);
    }, 250);
  }

  clearFilters(): void {
    this.query.set('');
    this.setStatus('all');
  }

  // ── Structured review: the AI reading, editable, beside the photos ──
  readonly analysis = signal<SubmissionAnalysis | null>(null);
  readonly analysisLoading = signal(false);
  /** Reviewer-editable label text (OCR slips, wrong panel). */
  readonly labelText = signal('');
  readonly reading = signal<ReadingForm | null>(null);

  open(s: Submission): void {
    this.selected.set(s);
    this.reviewNote = '';
    this.labelText.set(s.ingredients ?? '');
    this.analysis.set(null);
    this.reading.set(null);
    if (!s.barcode || !s.ingredients) return;
    this.analysisLoading.set(true);
    this.api.getSubmissionAnalysis(s.id).subscribe({
      next: (a) => {
        this.analysisLoading.set(false);
        this.analysis.set(a);
        const base = a.analysis?.correction?.extraction ?? a.analysis?.extraction;
        if (base) this.reading.set(toForm(base));
      },
      error: () => this.analysisLoading.set(false),
    });
  }

  patchReading(patch: Partial<ReadingForm>): void {
    const r = this.reading();
    if (r) this.reading.set({ ...r, ...patch });
  }

  /** Only the fields the reviewer actually changed vs the AI reading. */
  readonly correction = computed<Partial<Extraction> | null>(() => {
    const r = this.reading();
    const ai = this.analysis()?.analysis?.extraction;
    if (!r || !ai) return null;
    const edited: Extraction = {
      ingredients: list(r.ingredients, /\n|,/),
      insCodes: list(r.insCodes, /[,\s]+/).map((c) => c.replace(/^(ins|e)/i, '').toLowerCase()),
      allergens: list(r.allergens, /,/),
      hasAddedSugar: r.hasAddedSugar,
      hasAddedSalt: r.hasAddedSalt,
      addedSugarEnergyPercent: num(r.addedSugarEnergyPercent),
      sodiumMgPer100: num(r.sodiumMgPer100),
    };
    const out: Partial<Extraction> = {};
    for (const k of Object.keys(edited) as (keyof Extraction)[]) {
      if (!same(edited[k], ai[k])) (out as Record<string, unknown>)[k] = edited[k];
    }
    return Object.keys(out).length ? out : null;
  });

  readonly changedFields = computed(() => Object.keys(this.correction() ?? {}));
  isChanged = (field: string) => this.changedFields().includes(field);

  close(): void {
    if (!this.busy()) this.selected.set(null);
  }

  decide(action: 'approve' | 'reject'): void {
    const s = this.selected();
    if (!s) return;
    const label = s.name || s.barcode || 'submission';
    const note = this.reviewNote.trim() || undefined;
    const text = this.labelText().trim();
    const extras = {
      ingredients: text && text !== (s.ingredients ?? '').trim() ? text : undefined,
      correction: this.correction() ?? undefined,
    };
    const call = action === 'approve' ? this.api.approveSubmission(s.id, note, extras) : this.api.rejectSubmission(s.id, note);
    this.busy.set(true);
    call.subscribe({
      next: (r) => {
        this.busy.set(false);
        this.selected.set(null);
        if (action === 'approve') {
          const v = (r as { verdicts?: Record<string, string> | null })?.verdicts;
          const fixed = (r as { corrected?: string[] })?.corrected?.length;
          this.toast.success(
            `Approved "${label}".` +
              (v ? ` Under 2: ${v['under_2']} · 2–5: ${v['2_to_5']}.` : ' Product created.') +
              (fixed ? ` ${fixed} correction(s) saved.` : ''),
          );
        } else {
          this.toast.success(`Rejected "${label}".`);
        }
        this.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(
          e?.status === 404 ? 'Someone already reviewed this submission.' : `Could not ${action} this submission.`,
        );
        if (e?.status === 404) {
          this.selected.set(null);
          this.load();
        }
      },
    });
  }
}

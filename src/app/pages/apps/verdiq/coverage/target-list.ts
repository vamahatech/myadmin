import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { AdminApi } from '../../../../core/services/verdiq/admin-api';
import { TargetInput, TargetList as TargetListData, TargetRow, TargetStatus } from '../../../../core/models/verdiq/coverage.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { ToastService } from '../../../../core/services/toast.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { Modal } from '../../../../shared/components/modal/modal';
import { matchesQuery } from '../../../../shared/utils/client-list';

const STATUS_LABEL: Record<TargetStatus, string> = {
  covered: 'Covered',
  unscored: 'Needs a verdict',
  no_ingredients: 'No ingredients',
  missing: 'Not in catalog',
};

const STATUS_TONE: Record<TargetStatus, string> = {
  covered: 'badge-success',
  unscored: 'badge-info',
  no_ingredients: 'badge-warning',
  missing: 'badge-danger',
};

/** "barcode, name, brand, category, priority" per line — a store-walk sheet pasted from Sheets/Excel. */
function parseSheet(text: string): { rows: TargetInput[]; bad: number } {
  const rows: TargetInput[] = [];
  let bad = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = line.split(line.includes('\t') ? '\t' : ',').map((c) => c.trim());
    const [barcode, name, brand, category, priority] = cells;
    if (!name || /^name$/i.test(name)) {
      if (name) continue; // header row
      bad++;
      continue;
    }
    const bc = barcode?.replace(/\s/g, '') || null;
    if (bc && !/^[0-9]{6,14}$/.test(bc)) { bad++; continue; }
    const p = Number(priority);
    rows.push({ barcode: bc, name, brand: brand || null, category: category || null, priority: p === 1 || p === 3 ? p : 2 });
  }
  return { rows, bad };
}

// Coverage › Target list: the products parents of 0–5s actually buy, and
// whether a scan of each one gets an answer today. One number to drive up.
@Component({
  selector: 'app-target-list',
  imports: [DecimalPipe, RouterLink, IconComponent, SkeletonComponent, EmptyStateComponent, KpiCardComponent, Modal],
  templateUrl: './target-list.html',
  // .panel / .mini-table come from the analytics page's styles.
  styleUrls: ['../analytics/analytics.sass'],
})
export class TargetList {
  private api = inject(AdminApi);
  private toast = inject(ToastService);
  private perms = inject(PermissionService);

  readonly data = signal<TargetListData | null>(null);
  readonly error = signal<string | null>(null);
  readonly status = signal<TargetStatus | 'all'>('all');
  readonly mustHaveOnly = signal(false);
  readonly query = signal('');
  readonly busyId = signal<string | null>(null);
  readonly canEdit = computed(() => this.perms.can('verdiq', 'coverage', 'edit'));
  readonly canManage = computed(() => this.perms.can('verdiq', 'coverage', 'manage'));

  readonly statusLabel = STATUS_LABEL;
  readonly statusTone = STATUS_TONE;
  readonly statuses = Object.keys(STATUS_LABEL) as TargetStatus[];

  readonly rows = computed(() =>
    (this.data()?.rows ?? []).filter(
      (r) =>
        (this.status() === 'all' || r.status === this.status()) &&
        (!this.mustHaveOnly() || r.priority === 1) &&
        matchesQuery(this.query(), r.name, r.brand, r.barcode, r.category),
    ),
  );

  // Add / edit modal
  readonly editing = signal<{ id: string | null; form: TargetInput } | null>(null);
  // Bulk paste modal
  readonly pasting = signal(false);
  readonly sheet = signal('');
  readonly parsed = computed(() => parseSheet(this.sheet()));
  readonly saving = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.error.set(null);
    this.api.getTargets().subscribe({
      next: (d) => this.data.set(d),
      error: () => this.error.set('Could not load the target list.'),
    });
  }

  meta(r: TargetRow): string {
    return [r.brand, r.category].filter(Boolean).join(' · ');
  }

  /** What to do next for a row, in plain words. */
  nextStep(r: TargetRow): string {
    if (r.status === 'covered') return '';
    if (!r.barcode) return 'Add the barcode from the pack';
    if (r.status === 'missing') {
      if (r.pending_submission) return 'A parent submitted it — review in Submissions';
      if (r.pending_ingest) return 'A scraped lead is waiting — review in Ingest';
      return 'Add it in Products (photo the label)';
    }
    if (r.status === 'no_ingredients') return 'Add the ingredient text in Products';
    return 'Score now (one AI read per age band)';
  }

  openAdd(): void {
    this.editing.set({ id: null, form: { name: '', barcode: null, brand: null, category: null, priority: 2 } });
  }

  openEdit(r: TargetRow): void {
    this.editing.set({
      id: r.id,
      form: { name: r.name, barcode: r.barcode, brand: r.brand, category: r.category, priority: r.priority, source: r.source, note: r.note },
    });
  }

  patchForm(patch: Partial<TargetInput>): void {
    const e = this.editing();
    if (e) this.editing.set({ ...e, form: { ...e.form, ...patch } });
  }

  readonly formError = computed(() => {
    const f = this.editing()?.form;
    if (!f) return null;
    if (!f.name?.trim()) return 'Name is required.';
    if (f.barcode && !/^[0-9]{6,14}$/.test(f.barcode)) return 'Barcode is 6–14 digits.';
    return null;
  });

  saveForm(): void {
    const e = this.editing();
    if (!e || this.formError()) return;
    const body: TargetInput = {
      ...e.form,
      name: e.form.name.trim(),
      barcode: e.form.barcode?.trim() || null,
      brand: e.form.brand?.trim() || null,
      category: e.form.category?.trim() || null,
      source: e.form.source?.trim() || null,
    };
    this.saving.set(true);
    const req = e.id ? this.api.updateTarget(e.id, body) : this.api.addTarget(body);
    req.subscribe({
      next: () => { this.saving.set(false); this.editing.set(null); this.toast.success('Saved.'); this.load(); },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err?.status === 409 ? 'That barcode is already on the list.' : 'Could not save.');
      },
    });
  }

  importSheet(): void {
    const { rows } = this.parsed();
    if (!rows.length) return;
    this.saving.set(true);
    this.api.bulkAddTargets(rows).subscribe({
      next: (r) => {
        this.saving.set(false);
        this.pasting.set(false);
        this.sheet.set('');
        this.toast.success(`Added ${r.added}${r.skipped ? `, skipped ${r.skipped} already on the list` : ''}.`);
        this.load();
      },
      error: () => { this.saving.set(false); this.toast.error('Import failed. Nothing was added.'); },
    });
  }

  score(r: TargetRow): void {
    this.busyId.set(r.id);
    this.api.scoreTarget(r.id).subscribe({
      next: (res) => {
        this.busyId.set(null);
        this.toast.success(`Scored: under 2 → ${res.results['under_2']}, 2–5 → ${res.results['2_to_5']}`);
        this.load();
      },
      error: () => { this.busyId.set(null); this.toast.error('Could not score this product.'); },
    });
  }

  remove(r: TargetRow): void {
    this.busyId.set(r.id);
    this.api.deleteTarget(r.id).subscribe({
      next: () => { this.busyId.set(null); this.toast.success(`Removed ${r.name}.`); this.load(); },
      error: () => { this.busyId.set(null); this.toast.error('Could not remove it.'); },
    });
  }
}

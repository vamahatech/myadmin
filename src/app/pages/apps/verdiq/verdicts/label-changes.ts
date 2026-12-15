import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';

import { AdminApi } from '../../../../core/services/verdiq/admin-api';
import { LabelChange } from '../../../../core/models/verdiq/verdict.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { ToastService } from '../../../../core/services/toast.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

// Verdict review › Label changes: a parent's scan or submission shows a label
// that differs from the catalog's — the product may have a new recipe and its
// cached verdict may be out of date. Accept = this is the label now (re-score
// both bands; parents who checked it are alerted if stricter). Dismiss = OCR
// noise or a different pack; keep the catalog's label.
@Component({
  selector: 'app-label-changes',
  imports: [DatePipe, DecimalPipe, IconComponent, SkeletonComponent, EmptyStateComponent],
  templateUrl: './label-changes.html',
})
export class LabelChanges {
  private api = inject(AdminApi);
  private toast = inject(ToastService);
  private perms = inject(PermissionService);
  readonly canEdit = computed(() => this.perms.can('verdiq', 'verdicts', 'edit'));

  readonly rows = signal<LabelChange[] | null>(null);
  readonly error = signal<string | null>(null);
  readonly busyId = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.error.set(null);
    this.api.getLabelChanges().subscribe({
      next: (r) => this.rows.set(r.rows),
      error: () => this.error.set('Could not load label changes.'),
    });
  }

  verdictOf(c: LabelChange, band: string): string {
    return c.verdicts.find((v) => v.age_band === band)?.verdict ?? '—';
  }

  accept(c: LabelChange): void {
    this.busyId.set(c.id);
    this.api.acceptLabel(c.id).subscribe({
      next: (r) => {
        this.busyId.set(null);
        this.toast.success(
          `${c.name ?? c.barcode}: new label accepted. Under 2: ${r.verdicts['under_2']} · 2–5: ${r.verdicts['2_to_5']}` +
            (r.reusedAnalysis ? '' : ' (read once by the AI).'),
        );
        this.load();
      },
      error: () => { this.busyId.set(null); this.toast.error('Could not accept this label.'); },
    });
  }

  dismiss(c: LabelChange): void {
    this.busyId.set(c.id);
    this.api.dismissLabel(c.id).subscribe({
      next: () => { this.busyId.set(null); this.toast.success('Dismissed. The catalog label stays.'); this.load(); },
      error: () => { this.busyId.set(null); this.toast.error('Could not dismiss.'); },
    });
  }

  downloadEval(): void {
    this.api.getEvalExport().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `verdiq-eval-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.toast.error('Could not export the eval set.'),
    });
  }
}

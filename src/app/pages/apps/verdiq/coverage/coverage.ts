import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';

import { AdminApi } from '../../../../core/services/verdiq/admin-api';
import { GapsReport } from '../../../../core/models/verdiq/coverage.model';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { queryParamOr } from '../../../../shared/utils/route-params';
import { TargetList } from './target-list';

// Coverage & gaps — the "what needs to be added next" view. Surfaces the
// backfill worklist (missing nutrition), per-category scoreable coverage, and
// how thin the enrichment tables (double-standards, alternatives, additives) are.
@Component({
  selector: 'app-coverage',
  imports: [SkeletonComponent, PageHeaderComponent, IconComponent, DecimalPipe, TargetList],
  templateUrl: './coverage.html',
  styleUrl: './coverage.sass',
})
export class Coverage {
  private api = inject(AdminApi);

  /** Target list first: it's the coverage number that matters (features.md P2-5). */
  readonly tab = signal<'targets' | 'gaps'>(queryParamOr('tab', ['targets', 'gaps'] as const, 'targets'));
  readonly report = signal<GapsReport | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getGaps().subscribe({
      next: (r) => {
        this.report.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load gaps report.');
        this.loading.set(false);
      },
    });
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { AdminApi } from '../../../../core/services/verdiq/admin-api';
import {
  BADGE_LABEL, BadgeAward, BadgeKey, BadgeRef, Contributor, LADDER_UNIT, RecognitionKpis,
} from '../../../../core/models/verdiq/recognition.model';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { matchesQuery } from '../../../../shared/utils/client-list';
import { queryParamOr } from '../../../../shared/utils/route-params';

const TABS = ['overview', 'contributors', 'awards'] as const;
type Tab = (typeof TABS)[number];

// Recognition answers one question: are badges growing GOOD data? The
// contribution funnel (submitted → approved, approval rate, review time) sits
// next to badge holders. If approvals rise but the approval RATE falls,
// badges are encouraging rushed data — adjust. Read-only: badges come from
// rules, never by hand, and are never revoked.
@Component({
  selector: 'app-verdiq-recognition',
  imports: [DatePipe, DecimalPipe, RouterLink, PageHeaderComponent, IconComponent, SkeletonComponent, EmptyStateComponent, KpiCardComponent],
  templateUrl: './recognition.html',
  styleUrls: ['../analytics/analytics.sass'],
})
export class Recognition {
  private api = inject(AdminApi);

  readonly tab = signal<Tab>(queryParamOr('tab', TABS, 'overview'));
  readonly weeks = signal(8);
  readonly kpis = signal<RecognitionKpis | null>(null);
  readonly contributors = signal<Contributor[] | null>(null);
  readonly awards = signal<BadgeAward[] | null>(null);
  readonly error = signal<string | null>(null);
  readonly query = signal('');

  readonly badgeLabel = BADGE_LABEL;
  readonly ladderKeys = Object.keys(LADDER_UNIT) as (keyof typeof LADDER_UNIT)[];
  readonly ladderUnit = LADDER_UNIT;
  readonly maxSubmitted = computed(() => Math.max(1, ...(this.kpis()?.funnel ?? []).map((w) => w.submitted)));
  readonly filteredContributors = computed(() =>
    (this.contributors() ?? []).filter((c) => matchesQuery(this.query(), c.email, c.display_name)),
  );

  constructor() {
    this.load();
  }

  setTab(t: Tab): void {
    this.tab.set(t);
    this.load();
  }

  setWeeks(w: number): void {
    this.weeks.set(w);
    this.kpis.set(null);
    this.load();
  }

  load(): void {
    this.error.set(null);
    const fail = () => this.error.set('Could not load recognition data.');
    if (this.tab() === 'overview') this.api.getRecognitionKpis(this.weeks()).subscribe({ next: (k) => this.kpis.set(k), error: fail });
    if (this.tab() === 'contributors') this.api.getContributors().subscribe({ next: (r) => this.contributors.set(r.rows), error: fail });
    if (this.tab() === 'awards') this.api.getBadgeAwards().subscribe({ next: (r) => this.awards.set(r.rows), error: fail });
  }

  barHeight(n: number): string {
    return `${Math.max(3, (n / this.maxSubmitted()) * 100)}%`;
  }

  approvalRate(w: { approved: number; rejected: number }): string {
    const d = w.approved + w.rejected;
    return d ? `${Math.round((w.approved / d) * 100)}%` : '—';
  }

  badgeName(b: BadgeRef): string {
    const name = BADGE_LABEL[b.key as BadgeKey] ?? b.key;
    if (b.key === 'founding_parent') return b.number ? `${name} #${b.number}` : name;
    return `${name} L${b.tier}`;
  }

  /** Highest level per badge, so a contributor's row stays short. */
  topBadges(badges: BadgeRef[]): BadgeRef[] {
    const best = new Map<string, BadgeRef>();
    for (const b of badges) if ((best.get(b.key)?.tier ?? 0) < b.tier) best.set(b.key, b);
    return [...best.values()];
  }

  thankLink(c: Contributor): string {
    const name = c.display_name?.split(' ')[0] ?? '';
    return `mailto:${c.email}?subject=${encodeURIComponent('Thank you for helping Verdiq parents')}&body=${encodeURIComponent(
      `Hi ${name},\n\nProducts you added to Verdiq have been checked ${c.checks_by_others} times by other parents. Thank you!\n\n— The Verdiq team`,
    )}`;
  }
}

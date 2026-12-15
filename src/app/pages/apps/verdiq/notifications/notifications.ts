import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, JsonPipe, KeyValuePipe } from '@angular/common';
import { Router } from '@angular/router';

import { AdminApi } from '../../../../core/services/verdiq/admin-api';
import {
  Audience, CATEGORY_LABEL, Campaign, CampaignCategory, CampaignInput, JobRun, JobsReport, NotificationCategory,
  NotificationKpis, NotificationList, NotificationRow, NotificationStatus, SUPPRESS_LABEL, UserNotificationDetail,
} from '../../../../core/models/verdiq/notification.model';
import { PermissionService } from '../../../../core/services/permission.service';
import { ToastService } from '../../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { Modal } from '../../../../shared/components/modal/modal';
import { queryParamOr } from '../../../../shared/utils/route-params';

const TABS = ['kpis', 'history', 'campaigns', 'jobs'] as const;
type Tab = (typeof TABS)[number];
const STATUSES = ['all', 'queued', 'deferred', 'sent', 'failed', 'suppressed'] as const;

interface Draft {
  id: string | null;
  category: CampaignCategory;
  audienceType: Audience['type'];
  ageBand: 'under_2' | '2_to_5';
  inactiveDays: number;
  titleEn: string; titleHi: string; titleTe: string;
  bodyEn: string; bodyHi: string; bodyTe: string;
  route: string;
}

const emptyDraft = (): Draft => ({
  id: null, category: 'tips', audienceType: 'all', ageBand: 'under_2', inactiveDays: 14,
  titleEn: '', titleHi: '', titleTe: '', bodyEn: '', bodyHi: '', bodyTe: '', route: '',
});

/** Next Sunday 10:00 IST as a datetime-local value in the admin's own clock. */
function nextSundayTenIst(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60_000);
  const daysAhead = (7 - ist.getUTCDay()) % 7 || 7;
  const target = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + daysAhead, 10, 0) - 330 * 60_000);
  const local = new Date(target.getTime() - target.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

// Verdiq push notifications: KPIs (reach → delivery → engagement → fatigue),
// delivery history with per-user lookup, admin campaigns (weekly tips,
// announcements, recalls) and background-job health. The backend owns every
// sending rule (cap 3/week, quiet hours 21–08 IST, per-category opt-out).
@Component({
  selector: 'app-verdiq-notifications',
  imports: [
    DatePipe, DecimalPipe, JsonPipe, KeyValuePipe, PageHeaderComponent, IconComponent, SkeletonComponent, EmptyStateComponent,
    PaginationComponent, KpiCardComponent, Modal,
  ],
  templateUrl: './notifications.html',
  styleUrls: ['../analytics/analytics.sass', './notifications.sass'],
})
export class Notifications {
  private api = inject(AdminApi);
  private toast = inject(ToastService);
  private perms = inject(PermissionService);
  private router = inject(Router);

  readonly categoryLabel = CATEGORY_LABEL;
  readonly suppressLabel = (r: string | null) => (r ? SUPPRESS_LABEL[r] ?? r : '');
  readonly categories = Object.keys(CATEGORY_LABEL) as NotificationCategory[];
  readonly statuses = STATUSES;
  readonly canEdit = computed(() => this.perms.can('verdiq', 'notifications', 'edit'));
  readonly canManage = computed(() => this.perms.can('verdiq', 'notifications', 'manage'));

  readonly tab = signal<Tab>(queryParamOr('tab', TABS, 'kpis'));

  // ── KPIs ─────────────────────────────────────────────────────────
  readonly days = signal<7 | 30 | 90>(30);
  readonly kpis = signal<NotificationKpis | null>(null);
  readonly kpisLoading = signal(false);
  readonly kpisError = signal<string | null>(null);
  readonly maxSent = computed(() => Math.max(1, ...(this.kpis()?.series ?? []).map((p) => p.sent)));

  // ── History ──────────────────────────────────────────────────────
  readonly statusFilter = signal<(typeof STATUSES)[number]>(queryParamOr('status', STATUSES, 'all'));
  readonly categoryFilter = signal<NotificationCategory | 'all'>('all');
  readonly emailFilter = signal('');
  readonly page = signal(1);
  readonly pageSize = 50;
  readonly history = signal<NotificationList | null>(null);
  readonly historyLoading = signal(false);
  readonly historyError = signal<string | null>(null);
  readonly selectedRow = signal<NotificationRow | null>(null);
  readonly userDetail = signal<UserNotificationDetail | null>(null);
  private searchTimer?: ReturnType<typeof setTimeout>;

  // ── Campaigns ────────────────────────────────────────────────────
  readonly campaigns = signal<Campaign[] | null>(null);
  readonly campaignsLoading = signal(false);
  readonly draft = signal<Draft | null>(null);
  readonly audienceSize = signal<number | null>(null);
  readonly scheduleFor = signal(nextSundayTenIst());
  readonly busy = signal(false);

  // ── Jobs ─────────────────────────────────────────────────────────
  readonly jobs = signal<JobsReport | null>(null);
  readonly jobsLoading = signal(false);
  readonly runsFor = signal<string | null>(null);
  readonly runs = signal<JobRun[]>([]);

  constructor() {
    this.loadTab(this.tab());
  }

  setTab(t: Tab): void {
    this.tab.set(t);
    void this.router.navigate([], { queryParams: { tab: t }, queryParamsHandling: 'merge', replaceUrl: true });
    this.loadTab(t);
  }

  private loadTab(t: Tab): void {
    if (t === 'kpis') this.loadKpis();
    if (t === 'history') this.loadHistory();
    if (t === 'campaigns') this.loadCampaigns();
    if (t === 'jobs') this.loadJobs();
  }

  // ── KPIs ─────────────────────────────────────────────────────────
  setDays(d: 7 | 30 | 90): void {
    this.days.set(d);
    this.loadKpis();
  }

  loadKpis(): void {
    this.kpisLoading.set(true);
    this.kpisError.set(null);
    this.api.getNotificationKpis(this.days()).subscribe({
      next: (k) => { this.kpis.set(k); this.kpisLoading.set(false); },
      error: () => { this.kpisError.set('Could not load notification KPIs.'); this.kpisLoading.set(false); },
    });
  }

  barHeight(sent: number): string {
    return `${Math.max(3, (sent / this.maxSent()) * 100)}%`;
  }

  /** Rates get a colour only when they cross a line worth acting on. */
  rateTone(kind: 'open' | 'optout', pct: number | null): string {
    if (pct === null) return '';
    if (kind === 'optout') return pct >= 5 ? 'text-danger' : '';
    return pct < 5 ? 'text-warning' : '';
  }

  // ── History ──────────────────────────────────────────────────────
  loadHistory(): void {
    this.historyLoading.set(true);
    this.historyError.set(null);
    const status = this.statusFilter();
    const category = this.categoryFilter();
    this.api.getNotifications({
      status: status === 'all' ? undefined : (status as NotificationStatus),
      category: category === 'all' ? undefined : category,
      email: this.emailFilter() || undefined,
      limit: this.pageSize,
      offset: (this.page() - 1) * this.pageSize,
    }).subscribe({
      next: (h) => { this.history.set(h); this.historyLoading.set(false); },
      error: () => { this.historyError.set('Could not load notification history.'); this.historyLoading.set(false); },
    });
  }

  setStatusFilter(v: string): void {
    this.statusFilter.set(v as (typeof STATUSES)[number]);
    this.page.set(1);
    this.loadHistory();
  }

  setCategoryFilter(v: string): void {
    this.categoryFilter.set(v as NotificationCategory | 'all');
    this.page.set(1);
    this.loadHistory();
  }

  onEmailSearch(v: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.emailFilter.set(v.trim());
      this.page.set(1);
      this.loadHistory();
    }, 300);
  }

  setPage(p: number): void {
    this.page.set(p);
    this.loadHistory();
  }

  openRow(r: NotificationRow): void {
    this.selectedRow.set(r);
    this.userDetail.set(null);
    this.api.getUserNotifications(r.user_id).subscribe({
      next: (d) => this.userDetail.set(d),
      error: () => this.toast.error('Could not load this parent’s devices and preferences.'),
    });
  }

  closeRow(): void {
    this.selectedRow.set(null);
    this.userDetail.set(null);
  }

  statusTone(s: NotificationStatus): string {
    return { sent: 'badge-success', failed: 'badge-danger', suppressed: 'badge-neutral', queued: 'badge-info', deferred: 'badge-warning' }[s];
  }

  // ── Campaigns ────────────────────────────────────────────────────
  loadCampaigns(): void {
    this.campaignsLoading.set(true);
    this.api.getCampaigns().subscribe({
      next: (r) => { this.campaigns.set(r.rows); this.campaignsLoading.set(false); },
      error: () => { this.toast.error('Could not load campaigns.'); this.campaignsLoading.set(false); },
    });
  }

  newCampaign(): void {
    this.draft.set(emptyDraft());
    this.scheduleFor.set(nextSundayTenIst());
    this.refreshAudience();
  }

  editCampaign(c: Campaign): void {
    this.draft.set({
      id: c.id, category: c.category, audienceType: c.audience.type, ageBand: c.audience.ageBand ?? 'under_2',
      inactiveDays: c.audience.inactiveDays ?? 14,
      titleEn: c.title.en, titleHi: c.title.hi ?? '', titleTe: c.title.te ?? '',
      bodyEn: c.body.en, bodyHi: c.body.hi ?? '', bodyTe: c.body.te ?? '', route: c.route ?? '',
    });
    this.refreshAudience();
  }

  patchDraft(patch: Partial<Draft>): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, ...patch });
    if ('audienceType' in patch || 'ageBand' in patch || 'inactiveDays' in patch) this.refreshAudience();
  }

  readonly locales: { k: 'En' | 'Hi' | 'Te'; name: string }[] = [
    { k: 'En', name: 'English (required)' }, { k: 'Hi', name: 'Hindi' }, { k: 'Te', name: 'Telugu' },
  ];

  setText(field: 'title' | 'body', k: 'En' | 'Hi' | 'Te', value: string): void {
    this.patchDraft({ [`${field}${k}`]: value } as Partial<Draft>);
  }

  private audienceOf(d: Draft): Audience {
    if (d.audienceType === 'age_band') return { type: 'age_band', ageBand: d.ageBand };
    if (d.audienceType === 'inactive') return { type: 'inactive', inactiveDays: d.inactiveDays };
    return { type: 'all' };
  }

  private refreshAudience(): void {
    const d = this.draft();
    if (!d) return;
    this.audienceSize.set(null);
    this.api.getAudienceSize(this.audienceOf(d)).subscribe({ next: (r) => this.audienceSize.set(r.audienceSize) });
  }

  private inputOf(d: Draft): CampaignInput {
    const loc = (en: string, hi: string, te: string) => ({ en: en.trim(), ...(hi.trim() ? { hi: hi.trim() } : {}), ...(te.trim() ? { te: te.trim() } : {}) });
    return {
      category: d.category,
      title: loc(d.titleEn, d.titleHi, d.titleTe),
      body: loc(d.bodyEn, d.bodyHi, d.bodyTe),
      route: d.route.trim() || null,
      audience: this.audienceOf(d),
    };
  }

  readonly draftInvalid = computed(() => {
    const d = this.draft();
    if (!d) return 'No draft';
    if (!d.titleEn.trim() || !d.bodyEn.trim()) return 'English title and message are required.';
    if (d.route.trim() && !d.route.trim().startsWith('/')) return 'Link must be an in-app path starting with /';
    return null;
  });

  saveDraft(then?: (c: Campaign) => void): void {
    const d = this.draft();
    if (!d || this.draftInvalid()) return;
    this.busy.set(true);
    const req = d.id ? this.api.updateCampaign(d.id, this.inputOf(d)) : this.api.createCampaign(this.inputOf(d));
    req.subscribe({
      next: (c) => {
        this.busy.set(false);
        this.draft.set({ ...d, id: c.id });
        this.loadCampaigns();
        if (then) then(c);
        else this.toast.success('Draft saved.');
      },
      error: () => { this.busy.set(false); this.toast.error('Could not save the campaign.'); },
    });
  }

  testSend(): void {
    this.saveDraft((c) => {
      this.busy.set(true);
      this.api.testCampaign(c.id).subscribe({
        next: (r) => {
          this.busy.set(false);
          if (r.successCount > 0) this.toast.success(`Test sent to ${r.email}.`);
          else this.toast.error(r.error ?? `No device received it for ${r.email}.`);
        },
        error: (e) => {
          this.busy.set(false);
          this.toast.error(e?.error?.message ?? 'Test send failed. Is the console account signed in on a phone?');
        },
      });
    });
  }

  schedule(): void {
    const when = new Date(this.scheduleFor());
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) {
      this.toast.error('Pick a time in the future.');
      return;
    }
    this.saveDraft((c) => {
      this.busy.set(true);
      this.api.scheduleCampaign(c.id, when.toISOString()).subscribe({
        next: () => {
          this.busy.set(false);
          this.draft.set(null);
          this.toast.success('Scheduled. It goes out at the chosen time (deferred to 8 am if it lands in quiet hours).');
          this.loadCampaigns();
        },
        error: () => { this.busy.set(false); this.toast.error('Could not schedule the campaign.'); },
      });
    });
  }

  cancel(c: Campaign): void {
    this.busy.set(true);
    this.api.cancelCampaign(c.id).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.toast.success(r.unsentDropped ? `Cancelled. ${r.unsentDropped} unsent notifications dropped.` : 'Cancelled.');
        this.loadCampaigns();
      },
      error: () => { this.busy.set(false); this.toast.error('Could not cancel the campaign.'); },
    });
  }

  closeDraft(): void {
    if (!this.busy()) this.draft.set(null);
  }

  campaignTone(s: Campaign['status']): string {
    return { draft: 'badge-neutral', scheduled: 'badge-info', expanding: 'badge-info', done: 'badge-success', cancelled: 'badge-neutral' }[s];
  }

  audienceText(a: Audience): string {
    if (a.type === 'age_band') return a.ageBand === 'under_2' ? 'Parents of under-2s' : 'Parents of 2–5s';
    if (a.type === 'inactive') return `Inactive ${a.inactiveDays ?? 14}+ days`;
    return 'Everyone with push';
  }

  // ── Jobs ─────────────────────────────────────────────────────────
  loadJobs(): void {
    this.jobsLoading.set(true);
    this.api.getJobs().subscribe({
      next: (j) => { this.jobs.set(j); this.jobsLoading.set(false); },
      error: () => { this.toast.error('Could not load job health.'); this.jobsLoading.set(false); },
    });
  }

  duration(run: JobRun): string {
    if (!run.finished_at) return '—';
    const ms = new Date(run.finished_at).getTime() - new Date(run.started_at).getTime();
    return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
  }

  showRuns(name: string): void {
    if (this.runsFor() === name) {
      this.runsFor.set(null);
      return;
    }
    this.runsFor.set(name);
    this.runs.set([]);
    this.api.getJobRuns(name).subscribe({ next: (r) => this.runs.set(r.rows) });
  }

  runNow(name: string): void {
    this.busy.set(true);
    this.api.runJob(name).subscribe({
      next: (r) => {
        this.busy.set(false);
        if (r.status === 'ok') this.toast.success(`${name} ran.`);
        else if (r.status === 'skipped_locked') this.toast.error(`${name} is already running.`);
        else this.toast.error(`${name} failed: ${r.error ?? 'unknown error'}`);
        this.loadJobs();
        if (this.runsFor() === name) { this.runsFor.set(null); this.showRuns(name); }
      },
      error: () => { this.busy.set(false); this.toast.error(`Could not run ${name}.`); },
    });
  }
}

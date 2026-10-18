import { Component, DestroyRef, computed, inject, signal, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PermissionService } from '../../core/services/permission.service';
import { OverviewApi } from '../../core/services/overview.service';
import { QueryCache } from '../../core/data/query-cache';
import { findApp, AppTile } from '../../core/models/app-registry.model';
import {
  AppOverviewResult,
  AttentionItem,
  AttentionSeverity,
  CrossAppOverview,
  OverviewKpi,
  ServiceHealth,
  ServiceHealthReport,
  ServiceStatus,
} from '../../core/models/overview.model';
import { overviewRoute } from '../../core/models/overview-links';
import { GlobalHeaderComponent } from '../../shared/components/global-header/global-header.component';
import { AppRowComponent, AppStatus } from '../../shared/components/app-row/app-row.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

const REFRESH_MS = 60_000;

/** Icon for a KPI, from words in its id (backends own the ids; this is presentation only). */
const KPI_ICONS: [RegExp, IconName][] = [
  [/error/, 'alert-triangle'],
  [/feedback/, 'message'],
  [/submission/, 'inbox'],
  [/report/, 'flag'],
  [/scan/, 'search'],
  [/product/, 'package'],
  [/install/, 'smartphone'],
  [/push|device/, 'bell'],
  [/review/, 'eye'],
  [/draft/, 'pen'],
  [/publish|article/, 'file-text'],
  [/new_users|sign/, 'user-plus'],
  [/user/, 'users'],
];
const KPI_COLORS = ['var(--color-blue)', 'var(--color-success)', 'var(--color-gold)', 'var(--color-warning)', 'var(--color-danger)', 'var(--color-primary)'];

interface AppSection {
  app: AppTile;
  result: AppOverviewResult | undefined;
}

/**
 * Command-center Home: backend health, one ranked "needs attention" list across every
 * app the admin can open, and each app's KPIs. Data comes from vamaha-backend
 * GET /overview and GET /health/services, cached (QueryCache) and refreshed every minute.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, GlobalHeaderComponent, AppRowComponent, KpiCardComponent, IconComponent, SkeletonComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly api = inject(OverviewApi);
  private readonly cache = inject(QueryCache);
  private readonly destroyRef = inject(DestroyRef);
  private readonly perms = inject(PermissionService);

  readonly apps = this.perms.visibleApps;
  readonly ready = signal(false);

  readonly overview = signal<CrossAppOverview | null>(this.cache.peek('home:overview') ?? null);
  readonly health = signal<ServiceHealthReport | null>(this.cache.peek('home:health') ?? null);
  readonly overviewError = signal(false);
  readonly healthError = signal(false);
  readonly refreshing = signal(false);

  readonly greeting = computed(() => {
    const h = new Date().getHours();
    const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const first = this.auth.user()?.name?.split(/\s+/)[0];
    return first ? `${part}, ${first}` : part;
  });

  readonly sections = computed<AppSection[]>(() => {
    const results = this.overview()?.apps ?? [];
    return this.apps().map((app) => ({ app, result: results.find((r) => r.app === app.id) }));
  });

  readonly attention = computed(() => this.overview()?.attention ?? []);
  readonly attentionCounts = computed(() => {
    const out: Record<AttentionSeverity, number> = { critical: 0, warning: 0, info: 0 };
    for (const a of this.attention()) out[a.severity]++;
    return out;
  });

  readonly services = computed(() => this.health()?.services ?? []);

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    try {
      await this.auth.loadUser();
    } catch {
      this.auth.logout();
      void this.router.navigate(['/login']);
      return;
    }
    this.ready.set(true);
    void this.load(false);

    // Keep the morning screen live while it's open and visible.
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void this.load(true, true);
    }, REFRESH_MS);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  /** `force` refetches; `quiet` keeps the current data on screen without a spinner. */
  async load(force: boolean, quiet = false): Promise<void> {
    if (!quiet) this.refreshing.set(true);
    await Promise.all([
      this.cache
        .get('home:overview', () => this.api.getOverview(force && !quiet), 30_000, force)
        .then((o) => {
          this.overview.set(o);
          this.overviewError.set(false);
        })
        .catch(() => this.overviewError.set(true)),
      this.cache
        .get('home:health', () => this.api.getServiceHealth(), 30_000, force)
        .then((h) => {
          this.health.set(h);
          this.healthError.set(false);
        })
        .catch(() => this.healthError.set(true)),
    ]);
    this.refreshing.set(false);
  }

  // ── presentation helpers ────────────────────────────────────────────

  appName(id: string): string {
    return findApp(id)?.name ?? id;
  }

  appIcon(id: string): string {
    return findApp(id)?.icon ?? '';
  }

  attentionRoute(a: AttentionItem) {
    return overviewRoute(a.app, a.link);
  }

  kpiRoute(appId: string, k: OverviewKpi) {
    return k.link ? overviewRoute(appId, k.link) : null;
  }

  kpiIcon(k: OverviewKpi): IconName {
    return KPI_ICONS.find(([re]) => re.test(k.id))?.[1] ?? 'bar-chart';
  }

  kpiColor(i: number): string {
    return KPI_COLORS[i % KPI_COLORS.length];
  }

  severityIcon(s: AttentionSeverity): IconName {
    return s === 'info' ? 'info' : 'alert-triangle';
  }

  serviceFor(appId: string): ServiceHealth | undefined {
    return this.services().find((s) => s.apps.includes(appId));
  }

  /** Status chip on the app directory rows, from the probe of the backend serving it. */
  rowStatus(appId: string): AppStatus | null {
    if (!this.health()) return this.healthError() ? null : 'checking';
    const s = this.serviceFor(appId)?.status;
    if (!s || s === 'unknown') return null;
    return s === 'down' ? 'down' : 'ok';
  }

  statusLabel(s: ServiceStatus): string {
    return { up: 'Operational', degraded: 'Degraded', down: 'Down', unknown: 'No data' }[s];
  }

  /** Bar colour for one hour of the uptime strip. */
  hourTone(uptime: number | null): string {
    if (uptime === null) return 'var(--color-border)';
    if (uptime >= 99.9) return 'var(--color-success)';
    if (uptime >= 95) return 'var(--color-warning)';
    return 'var(--color-danger)';
  }

  /** Last 24 hourly buckets, oldest first, padded so the strip always has 24 slots. */
  hours(s: ServiceHealth): { label: string; uptime: number | null }[] {
    const byHour = new Map(s.hourly.map((h) => [new Date(h.hour).getTime(), h.uptime]));
    const now = new Date();
    now.setMinutes(0, 0, 0);
    return Array.from({ length: 24 }, (_, i) => {
      const t = new Date(now.getTime() - (23 - i) * 3_600_000);
      const uptime = byHour.get(t.getTime()) ?? null;
      const label = `${t.toLocaleTimeString([], { hour: 'numeric' })}: ${uptime === null ? 'no data' : uptime + '% up'}`;
      return { label, uptime };
    });
  }
}

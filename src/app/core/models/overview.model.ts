// Shapes of vamaha-backend GET /overview and GET /health/services (the command-center
// Home). Mirrors vamaha-backend src/modules/overview/overview.types.ts and
// src/modules/health/service-health.logic.ts — keep them in sync.

export interface OverviewLink {
  /** Console module id (a nav item's module); '' = the app's landing page. */
  module: string;
  query?: Record<string, string>;
}

export interface OverviewKpi {
  id: string;
  label: string;
  value: number;
  /** Same metric one period earlier; null = not comparable. */
  prev: number | null;
  module: string;
  link?: OverviewLink;
}

export type AttentionSeverity = 'critical' | 'warning' | 'info';

export interface AttentionItem {
  id: string;
  app: string;
  severity: AttentionSeverity;
  title: string;
  count: number;
  module: string;
  link: OverviewLink;
}

export type AppOverviewResult =
  | { app: string; ok: true; generatedAt: string; kpis: OverviewKpi[]; attention: Omit<AttentionItem, 'app'>[] }
  | { app: string; ok: false; error: string };

export interface CrossAppOverview {
  generatedAt: string;
  apps: AppOverviewResult[];
  /** Every app's items merged, most severe first. */
  attention: AttentionItem[];
}

export type ServiceStatus = 'up' | 'degraded' | 'down' | 'unknown';

export interface ServiceIncident {
  startedAt: string;
  endedAt: string | null;
  checks: number;
  reason: string | null;
}

export interface ServiceHealth {
  id: string;
  name: string;
  /** Console apps this backend serves. */
  apps: string[];
  status: ServiceStatus;
  lastCheckedAt: string | null;
  latencyMs: number | null;
  lastError: string | null;
  uptime24h: number | null;
  uptime7d: number | null;
  p95LatencyMs24h: number | null;
  hourly: { hour: string; uptime: number | null; avgLatencyMs: number | null }[];
  incidents: ServiceIncident[];
}

export interface ServiceHealthReport {
  probeEnabled: boolean;
  services: ServiceHealth[];
}

import { test as base, Page, Route } from '@playwright/test';

// Mocked console APIs for e2e tests. Every request to vamaha-backend, Verdiq or
// RenewLoop is answered here; anything unexpected gets a 404 so a test fails loudly
// instead of reaching a real server.

const API = 'http://localhost:9991/api';
const VERDIQ = 'http://localhost:3009';
const RENEWLOOP = 'http://127.0.0.1:3300';

export type Grants = Record<string, { role: 'VIEWER' | 'EDITOR' | 'MANAGER'; modules: string[] }>;

export interface MockState {
  superadmin: boolean;
  apps: Grants;
  unread: number;
  /** Request log: "METHOD /path" + body, for assertions. */
  calls: { method: string; path: string; body: unknown }[];
}

const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
export const fakeToken = () =>
  `${b64({ alg: 'HS256' })}.${b64({ sub: 'u1', exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;

function hourly(bad: number[] = []) {
  return Array.from({ length: 24 }, (_, i) => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() - (23 - i));
    return { hour: d.toISOString(), uptime: bad.includes(i) ? 50 : 100, avgLatencyMs: 40 };
  });
}

const ALL_SERVICES = [
  { id: 'vamaha-backend', name: 'Vamaha API', apps: ['vamaha', 'emi-planner'], status: 'up', lastCheckedAt: iso(30e3), latencyMs: 6, lastError: null, uptime24h: 100, uptime7d: 99.98, p95LatencyMs24h: 11, hourly: hourly(), incidents: [] },
  { id: 'verdiq', name: 'Verdiq API', apps: ['verdiq'], status: 'up', lastCheckedAt: iso(30e3), latencyMs: 48, lastError: null, uptime24h: 100, uptime7d: 99.7, p95LatencyMs24h: 68, hourly: hourly(), incidents: [] },
  { id: 'renewloop', name: 'RenewLoop API', apps: ['renewloop'], status: 'down', lastCheckedAt: iso(20e3), latencyMs: null, lastError: 'HTTP 503', uptime24h: 97.9, uptime7d: 99.6, p95LatencyMs24h: 20, hourly: hourly([22, 23]), incidents: [{ startedAt: iso(4 * 6e4), endedAt: null, checks: 4, reason: 'HTTP 503' }] },
];

const KPIS: Record<string, unknown[]> = {
  vamaha: [{ id: 'in_review', label: 'In review', value: 2, prev: null, module: 'articles', link: { module: 'articles', query: { status: 'IN_REVIEW' } } }],
  'emi-planner': [{ id: 'active_installs_7d', label: 'Active installs · 7d', value: 1284, prev: 1190, module: 'analytics', link: { module: 'analytics' } }],
  verdiq: [{ id: 'pending_submissions', label: 'Pending submissions', value: 5, prev: null, module: 'submissions', link: { module: 'submissions' } }],
  renewloop: [{ id: 'open_errors', label: 'Open error issues', value: 4, prev: null, module: 'errors', link: { module: 'errors', query: { status: 'open' } } }],
};

const ATTENTION = [
  { app: 'renewloop', id: 'errors_regressed', severity: 'critical', title: '1 resolved error came back', count: 1, module: 'errors', link: { module: 'errors', query: { status: 'new' } } },
  { app: 'verdiq', id: 'inactive_testers', severity: 'warning', title: '3 testers inactive for 14+ days', count: 3, module: 'users', link: { module: 'users', query: { filter: 'inactive' } } },
];

function visible(s: MockState, app: string) {
  return s.superadmin || !!s.apps[app];
}

function notifications(s: MockState) {
  const items = [
    { id: '11111111-1111-4111-8111-111111111111', app: 'renewloop', alertKey: 'service:renewloop:down', severity: 'critical', title: 'RenewLoop API is down (HTTP 503)', link: { module: '' }, readAt: null, createdAt: iso(5 * 6e4) },
    { id: '22222222-2222-4222-8222-222222222222', app: 'renewloop', alertKey: 'renewloop:errors_regressed', severity: 'critical', title: '1 resolved error came back', link: { module: 'errors', query: { status: 'new' } }, readAt: null, createdAt: iso(9 * 6e4) },
    { id: '33333333-3333-4333-8333-333333333333', app: 'verdiq', alertKey: 'verdiq:submissions_waiting', severity: 'warning', title: '2 submissions waiting more than 2 days', link: { module: 'submissions' }, readAt: iso(36e5), createdAt: iso(2 * 36e5) },
  ];
  return { items, unreadCount: s.unread };
}

async function handle(route: Route, s: MockState) {
  const req = route.request();
  const url = new URL(req.url());
  const path = url.pathname.replace(/^\/api/, '');
  const method = req.method();
  let body: unknown = null;
  try {
    body = req.postDataJSON();
  } catch {
    body = null;
  }
  s.calls.push({ method, path, body });
  const ok = (data: unknown) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });

  if (url.origin !== new URL(API).origin) {
    // Verdiq / RenewLoop: empty but valid answers, enough for pages to render.
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rows: [], counts: {}, users: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } }) });
  }

  if (path === '/auth/login' && method === 'POST') return ok({ accessToken: fakeToken() });
  if (path === '/auth/me')
    return ok({ id: 'u1', email: 'asha@vamaha.tech', name: 'Asha Rao', role: s.superadmin ? 'SUPERADMIN' : 'ADMIN', permissions: { superadmin: s.superadmin, apps: s.apps, catalog: {} } });
  if (path === '/health/services')
    return ok({ probeEnabled: true, services: ALL_SERVICES.filter((x) => x.apps.some((a) => visible(s, a))) });
  if (path === '/overview') {
    const apps = Object.keys(KPIS).filter((a) => visible(s, a));
    return ok({
      generatedAt: new Date().toISOString(),
      apps: apps.map((app) => ({ app, ok: true, generatedAt: '', kpis: KPIS[app], attention: [] })),
      attention: ATTENTION.filter((a) => visible(s, a.app)),
    });
  }
  if (path.startsWith('/app-sessions/'))
    return ok({ token: fakeToken(), expiresAt: new Date(Date.now() + 9e5).toISOString() });
  if (path === '/notifications' && method === 'GET') return ok(notifications(s));
  if (path === '/notifications/read' && method === 'POST') {
    s.unread = 0;
    return ok({ updated: 1 });
  }
  if (path === '/notifications/preferences' && method === 'GET')
    return ok({ email: true, emailMinSeverity: 'critical', push: true, pushMinSeverity: 'warning', emailAvailable: true, pushPublicKey: null, devices: [] });
  if (path === '/notifications/preferences' && method === 'PUT')
    return ok({ ...(body as object), emailAvailable: true, pushPublicKey: null, devices: [] });
  if (path === '/notifications/test' && method === 'POST') return ok({ bell: 1, email: 1, push: 0 });
  if (path === '/articles/admin/all') return ok([]);
  return route.fulfill({ status: 404, contentType: 'application/json', body: '{"success":false}' });
}

export const test = base.extend<{ api: MockState; signIn: (opts?: Partial<Pick<MockState, 'superadmin' | 'apps'>>) => Promise<void> }>({
  api: async ({ page }, use) => {
    const state: MockState = { superadmin: true, apps: {}, unread: 2, calls: [] };
    for (const origin of [API, VERDIQ, RENEWLOOP]) {
      await page.route(`${origin}/**`, (route) => handle(route, state));
    }
    await use(state);
  },
  signIn: async ({ page, api }, use) => {
    await use(async (opts = {}) => {
      Object.assign(api, opts);
      await page.addInitScript((t) => localStorage.setItem('vamaha_admin_token', t), fakeToken());
    });
  },
});

export { expect } from '@playwright/test';

/** Horizontal overflow of the page in CSS px (0 = fits). */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

import type { IconName } from '../../shared/components/icon/icon.component';

export interface AppTile {
  id: string;
  name: string;
  icon: string;
  accentColor: string;
  route: string;
  /** One line, shown under the app name on the tile-home ledger. */
  tagline: string;
  /** How this app authenticates: 'shell' reuses the shell's AuthService token
   *  directly; 'service-credential' silently logs in to that app's own
   *  backend via AppSessionService (see Verdiq below). */
  authMode: 'shell' | 'service-credential';
  /** Where native crashes/ANRs live (Play Console Android vitals, Crashlytics…);
   *  linked from the app's Errors page. See docs/standards/monitoring-standard.md. */
  crashConsoleUrl?: string;
  /** Sidebar modules, in order. The single source for the sidebar, command palette,
   *  module guard and the admin access editor. */
  nav: AppNavItem[];
}

export const APP_REGISTRY: AppTile[] = [
  {
    id: 'vamaha',
    name: 'Vamaha',
    icon: 'vamaha.svg',
    accentColor: 'var(--color-primary)',
    route: '/apps/vamaha',
    tagline: 'Articles and push notifications for the site and app.',
    authMode: 'shell',
    nav: [
      { label: 'Articles', icon: 'file-text', path: '', module: 'articles', activePrefixes: ['articles'] },
      { label: 'Push notifications', icon: 'bell', path: 'push' },
    ],
  },
  {
    id: 'emi-planner',
    name: 'EMI Planner',
    icon: 'emiplanner.png',
    accentColor: 'var(--color-gold)',
    route: '/apps/emi-planner/analytics',
    tagline: 'Usage analytics for the loan calculator.',
    authMode: 'shell',
    nav: [
      { label: 'Analytics', icon: 'bar-chart', path: 'analytics' },
      { label: 'Push & retention', icon: 'bell', path: 'push' },
      { label: 'Feedback', icon: 'message', path: 'feedback' },
    ],
  },
  {
    id: 'verdiq',
    name: 'Verdiq',
    icon: 'verdiq.png',
    accentColor: 'var(--color-blue)',
    route: '/apps/verdiq',
    tagline: 'Child food safety verdicts, products, and moderation.',
    authMode: 'service-credential',
    nav: [
      { label: 'Overview', icon: 'layout', path: 'overview', group: 'Insights' },
      { label: 'Coverage & gaps', icon: 'target', path: 'coverage', group: 'Insights' },
      { label: 'Analytics', icon: 'trending-up', path: 'analytics', group: 'Insights' },
      { label: 'Products', icon: 'package', path: 'products', group: 'Catalog' },
      { label: 'Additives (INS)', icon: 'flask', path: 'additives', group: 'Catalog' },
      { label: 'Double standards', icon: 'globe', path: 'double-standards', group: 'Catalog' },
      { label: 'Alternatives', icon: 'repeat', path: 'alternatives', group: 'Catalog' },
      { label: 'Verdict review', icon: 'scale', path: 'verdicts', group: 'Moderation' },
      { label: 'Submissions', icon: 'inbox', path: 'submissions', group: 'Moderation' },
      { label: 'Reports', icon: 'flag', path: 'reports', group: 'Moderation' },
      { label: 'Feedback', icon: 'message', path: 'feedback', group: 'Moderation' },
      { label: 'Ingest review', icon: 'cart', path: 'ingest', group: 'Moderation' },
      { label: 'Users & testers', icon: 'users', path: 'users', group: 'Admin' },
      { label: 'Recognition', icon: 'star', path: 'recognition', group: 'Insights' },
      { label: 'Notifications', icon: 'bell', path: 'notifications', group: 'Admin' },
    ],
  },
  {
    id: 'renewloop',
    name: 'RenewLoop',
    icon: 'renewloop.png',
    accentColor: 'var(--color-primary)',
    route: '/apps/renewloop/users',
    tagline: 'Subscription renewals: user accounts and push notifications.',
    authMode: 'service-credential',
    crashConsoleUrl: 'https://play.google.com/console/',
    nav: [
      { label: 'Users', icon: 'users', path: 'users' },
      { label: 'Activity', icon: 'activity', path: 'activity' },
      { label: 'Feedback', icon: 'message', path: 'feedback' },
      { label: 'Errors', icon: 'alert-triangle', path: 'errors' },
      { label: 'Notifications', icon: 'bell', path: 'notifications' },
    ],
  },
];

/** One entry in an app's sidebar. Each app supplies its own list via route
 *  data; the shared AppSidebar only renders it. */
export interface AppNavItem {
  label: string;
  icon: IconName;
  /** Relative to the app's base route; '' is the app's landing page. */
  path: string;
  /** Extra child paths that should also mark this item active
   *  (e.g. an article editor under the Articles list). */
  activePrefixes?: string[];
  /** Permission module id (vamaha-backend APP_MODULES). Defaults to the first path
   *  segment; set it when the path doesn't say (e.g. an app's '' landing page). */
  module?: string;
  /** Optional sidebar section label. Consecutive items with the same group
   *  render under one heading; apps with few items can omit it. */
  group?: string;
}

/** Base route of an app's section, e.g. '/apps/verdiq'. */
export function appBase(id: string): string {
  return `/apps/${id}`;
}

/** Sidebar modules of an app (empty for an unknown id). */
export function appNav(id: string): AppNavItem[] {
  return findApp(id)?.nav ?? [];
}

export function findApp(id: string | undefined): AppTile | undefined {
  return APP_REGISTRY.find(a => a.id === id);
}

/** Absolute link for a nav item under an app's base route. */
export function navLink(basePath: string, item: AppNavItem): string {
  return item.path ? `${basePath}/${item.path}` : basePath;
}

/** Whether `url` belongs to `item` (exact, a child path, or an activePrefix). */
export function isNavActive(url: string, basePath: string, item: AppNavItem): boolean {
  const path = url.split(/[?#]/)[0];
  const target = navLink(basePath, item);
  if (path === target) return true;
  // The landing item ('') only matches exactly, or it would light up for
  // every other page in the app.
  if (item.path && path.startsWith(target + '/')) return true;
  return (item.activePrefixes ?? []).some(p => {
    const prefix = `${basePath}/${p}`;
    return path === prefix || path.startsWith(prefix + '/');
  });
}

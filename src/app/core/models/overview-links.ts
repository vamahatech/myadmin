// Turns an overview link ({ module, query }) into a console route, via the app registry,
// so backends never hard-code console URLs.
import { appBase, findApp, navLink } from './app-registry.model';
import { navModule } from '../services/permission.service';
import type { OverviewLink } from './overview.model';

export interface ConsoleRoute {
  path: string;
  query: Record<string, string>;
}

export function overviewRoute(appId: string, link: OverviewLink | undefined): ConsoleRoute {
  const app = findApp(appId);
  if (!app) return { path: '/', query: {} };
  const item = link?.module ? app.nav.find((n) => navModule(n) === link.module) : undefined;
  return {
    path: item ? navLink(appBase(app.id), item) : app.route,
    query: link?.query ?? {},
  };
}

/** Percent change from prev to value, or null when there's no fair comparison. */
export function deltaPct(value: number, prev: number | null): number | null {
  if (prev === null || prev === 0) return null;
  return Math.round(((value - prev) / prev) * 1000) / 10;
}

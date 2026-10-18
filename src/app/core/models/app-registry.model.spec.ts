import { APP_REGISTRY, appNav, isNavActive, navLink } from './app-registry.model';
import { navModule } from '../services/permission.service';

describe('app registry', () => {
  it('gives every app a nav whose modules are unique', () => {
    for (const app of APP_REGISTRY) {
      expect(app.nav.length, app.id).toBeGreaterThan(0);
      const modules = app.nav.map(navModule);
      expect(new Set(modules).size, app.id).toBe(modules.length);
    }
  });

  it('returns an empty nav for an unknown app', () => {
    expect(appNav('nope')).toEqual([]);
  });

  it('builds links under the base path', () => {
    expect(navLink('/apps/verdiq', { label: 'x', icon: 'users', path: 'users' })).toBe('/apps/verdiq/users');
    expect(navLink('/apps/vamaha', { label: 'x', icon: 'users', path: '' })).toBe('/apps/vamaha');
  });
});

describe('isNavActive', () => {
  const base = '/apps/vamaha';
  const articles = { label: 'Articles', icon: 'file-text' as const, path: '', activePrefixes: ['articles'] };
  const push = { label: 'Push', icon: 'bell' as const, path: 'push' };

  it('matches the landing item only exactly or via its prefixes', () => {
    expect(isNavActive('/apps/vamaha', base, articles)).toBe(true);
    expect(isNavActive('/apps/vamaha/articles/42', base, articles)).toBe(true);
    expect(isNavActive('/apps/vamaha/push', base, articles)).toBe(false);
  });

  it('matches child paths and ignores the query string', () => {
    expect(isNavActive('/apps/vamaha/push?x=1', base, push)).toBe(true);
    expect(isNavActive('/apps/vamaha/pushy', base, push)).toBe(false);
  });
});

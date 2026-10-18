import { allows, Permissions } from './permissions.model';

const perms = (apps: Permissions['apps'], superadmin = false): Permissions => ({ superadmin, apps, catalog: {} });

describe('allows', () => {
  it('denies everything without permissions', () => {
    expect(allows(null, 'verdiq', null, 'view')).toBe(false);
  });

  it('lets a superadmin do anything, even on apps not listed', () => {
    expect(allows(perms({}, true), 'renewloop', 'errors', 'manage')).toBe(true);
  });

  it('denies an app the admin has no grant for', () => {
    expect(allows(perms({ verdiq: { role: 'MANAGER', modules: [] } }), 'renewloop', null, 'view')).toBe(false);
  });

  it('ranks roles: viewer < editor < manager', () => {
    const p = perms({ verdiq: { role: 'EDITOR', modules: [] } });
    expect(allows(p, 'verdiq', 'products', 'view')).toBe(true);
    expect(allows(p, 'verdiq', 'products', 'edit')).toBe(true);
    expect(allows(p, 'verdiq', 'products', 'manage')).toBe(false);
  });

  it('treats an empty module list as every module', () => {
    expect(allows(perms({ verdiq: { role: 'VIEWER', modules: [] } }), 'verdiq', 'ingest', 'view')).toBe(true);
  });

  it('limits to the listed modules when there are any', () => {
    const p = perms({ verdiq: { role: 'MANAGER', modules: ['reports'] } });
    expect(allows(p, 'verdiq', 'reports', 'manage')).toBe(true);
    expect(allows(p, 'verdiq', 'products', 'view')).toBe(false);
    // App-level checks (module null) pass with any grant.
    expect(allows(p, 'verdiq', null, 'view')).toBe(true);
  });
});

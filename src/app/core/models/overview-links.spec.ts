import { deltaPct, overviewRoute } from './overview-links';

describe('overviewRoute', () => {
  it('maps a module to its sidebar page and keeps the query', () => {
    expect(overviewRoute('renewloop', { module: 'errors', query: { status: 'open' } })).toEqual({
      path: '/apps/renewloop/errors',
      query: { status: 'open' },
    });
  });

  it('maps a module declared explicitly on a landing item', () => {
    expect(overviewRoute('vamaha', { module: 'articles' }).path).toBe('/apps/vamaha');
  });

  it("falls back to the app's landing page for an empty or unknown module", () => {
    expect(overviewRoute('emi-planner', { module: '' }).path).toBe('/apps/emi-planner/analytics');
    expect(overviewRoute('verdiq', { module: 'nope' }).path).toBe('/apps/verdiq');
  });

  it('goes home for an unknown app', () => {
    expect(overviewRoute('ghost', { module: 'x' })).toEqual({ path: '/', query: {} });
  });
});

describe('deltaPct', () => {
  it('is null without a fair previous value', () => {
    expect(deltaPct(5, null)).toBeNull();
    expect(deltaPct(5, 0)).toBeNull();
  });

  it('rounds to one decimal', () => {
    expect(deltaPct(120, 100)).toBe(20);
    expect(deltaPct(2, 3)).toBe(-33.3);
  });
});

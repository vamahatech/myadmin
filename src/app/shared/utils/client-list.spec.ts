import { emailName, matchesQuery, pageOf } from './client-list';

describe('matchesQuery', () => {
  it('matches everything for an empty query', () => {
    expect(matchesQuery('   ', 'anything')).toBe(true);
  });

  it('needs every word somewhere across the fields, ignoring case', () => {
    expect(matchesQuery('maggi NESTLE', 'Maggi noodles', 'Nestlé', 'nestle india')).toBe(true);
    expect(matchesQuery('maggi amul', 'Maggi noodles', 'Nestlé')).toBe(false);
  });

  it('skips null and undefined fields', () => {
    expect(matchesQuery('890', null, undefined, '8901000')).toBe(true);
  });
});

describe('pageOf', () => {
  const rows = Array.from({ length: 45 }, (_, i) => i);

  it('returns the rows for a 1-based page', () => {
    expect(pageOf(rows, 1, 20)).toEqual(rows.slice(0, 20));
    expect(pageOf(rows, 3, 20)).toEqual([40, 41, 42, 43, 44]);
  });

  it('returns nothing past the last page', () => {
    expect(pageOf(rows, 4, 20)).toEqual([]);
  });
});

describe('emailName', () => {
  it('takes the part before the @', () => {
    expect(emailName('vamsi973@yahoo.com')).toBe('vamsi973');
    expect(emailName(null)).toBe('');
  });
});

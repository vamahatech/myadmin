import { of, throwError } from 'rxjs';
import { QueryCache } from './query-cache';

describe('QueryCache', () => {
  let cache: QueryCache;

  beforeEach(() => {
    cache = new QueryCache();
    vi.useFakeTimers();
  });

  afterEach(() => vi.useRealTimers());

  it('shares one request between parallel callers', async () => {
    const fetch = vi.fn(() => Promise.resolve(42));
    const [a, b] = await Promise.all([cache.get('k', fetch), cache.get('k', fetch)]);
    expect([a, b]).toEqual([42, 42]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('serves fresh data from memory and refetches once stale', async () => {
    const fetch = vi.fn(() => of('v'));
    await cache.get('k', fetch, 1000);
    vi.advanceTimersByTime(500);
    await cache.get('k', fetch, 1000);
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(600);
    await cache.get('k', fetch, 1000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('always fetches when forced', async () => {
    const fetch = vi.fn(() => of(1));
    await cache.get('k', fetch);
    await cache.get('k', fetch, 30_000, true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps the last good value when a refresh fails', async () => {
    await cache.get('k', () => of('good'));
    await expect(cache.get('k', () => throwError(() => new Error('down')), 0, true)).rejects.toThrow('down');
    expect(cache.peek('k')).toBe('good');
  });

  it('invalidates by key prefix', async () => {
    await cache.get('verdiq:a', () => of(1));
    await cache.get('renewloop:a', () => of(2));
    cache.invalidate('verdiq:');
    expect(cache.peek('verdiq:a')).toBeUndefined();
    expect(cache.peek('renewloop:a')).toBe(2);
  });
});

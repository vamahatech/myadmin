import { DestroyRef, Injectable, inject, signal, Signal } from '@angular/core';
import { Observable, firstValueFrom, isObservable } from 'rxjs';

type Fetcher<T> = () => Observable<T> | Promise<T>;

interface Entry {
  data?: unknown;
  at: number;
  inflight?: Promise<unknown>;
}

/**
 * In-memory cache for API reads, shared app-wide:
 *  - parallel callers of the same key share one request
 *  - data newer than `staleMs` is served without a request (instant back-navigation)
 *  - `invalidate(prefix)` after a write makes the next read refetch
 * Keys are strings like 'renewloop:users:stats'. Cleared on sign-out.
 */
@Injectable({ providedIn: 'root' })
export class QueryCache {
  private readonly entries = new Map<string, Entry>();

  /** Cached value if still fresh, else fetch (deduped). `force` always fetches. */
  async get<T>(key: string, fetcher: Fetcher<T>, staleMs = 30_000, force = false): Promise<T> {
    const entry = this.entries.get(key);
    if (entry?.inflight) return entry.inflight as Promise<T>;
    if (!force && entry && 'data' in entry && Date.now() - entry.at < staleMs) return entry.data as T;

    const run = fetcher();
    const pending = (isObservable(run) ? firstValueFrom(run) : run).then(
      (data) => {
        this.entries.set(key, { data, at: Date.now() });
        return data;
      },
      (err: unknown) => {
        // Keep the last good data (if any) so a failed refresh doesn't blank the page.
        if (entry && 'data' in entry) this.entries.set(key, { data: entry.data, at: entry.at });
        else this.entries.delete(key);
        throw err;
      },
    );
    this.entries.set(key, { ...entry, at: entry?.at ?? 0, inflight: pending });
    return pending;
  }

  /** Last known value for a key, fresh or not. */
  peek<T>(key: string): T | undefined {
    return this.entries.get(key)?.data as T | undefined;
  }

  /** Drop every key that starts with `prefix` (or everything when omitted). */
  invalidate(prefix = ''): void {
    for (const key of [...this.entries.keys()]) {
      if (key.startsWith(prefix)) this.entries.delete(key);
    }
  }
}

export interface QueryRef<T> {
  readonly data: Signal<T | undefined>;
  readonly loading: Signal<boolean>;
  readonly error: Signal<unknown>;
  /** Fetch again; `force` (default true) skips the cache. */
  refetch(force?: boolean): Promise<void>;
}

export interface QueryOptions<T> {
  key: string;
  fetch: Fetcher<T>;
  /** How long data counts as fresh. Default 30 s. */
  staleMs?: number;
  /** Refetch (if stale) when the tab regains focus. Default true. */
  refetchOnFocus?: boolean;
}

/**
 * Signals over QueryCache for a component. Call in an injection context:
 *   readonly stats = query({ key: 'renewloop:users:stats', fetch: () => this.api.getStats() });
 * Shows cached data immediately (even if stale) and refreshes in the background.
 */
export function query<T>(opts: QueryOptions<T>): QueryRef<T> {
  const cache = inject(QueryCache);
  const staleMs = opts.staleMs ?? 30_000;
  const data = signal<T | undefined>(cache.peek<T>(opts.key));
  const loading = signal(false);
  const error = signal<unknown>(null);

  const load = async (force: boolean): Promise<void> => {
    loading.set(true);
    error.set(null);
    try {
      data.set(await cache.get(opts.key, opts.fetch, staleMs, force));
    } catch (e) {
      error.set(e ?? new Error('Request failed'));
    } finally {
      loading.set(false);
    }
  };

  if (opts.refetchOnFocus !== false && typeof window !== 'undefined') {
    const onFocus = () => void load(false);
    window.addEventListener('focus', onFocus);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('focus', onFocus));
  }

  void load(false);
  return { data, loading, error, refetch: (force = true) => load(force) };
}

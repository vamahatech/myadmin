import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/**
 * A page's starting filter from the URL (e.g. ?status=open from a Home attention link),
 * accepted only if it's one of `allowed`. Call in an injection context (field initialiser).
 */
export function queryParamOr<T extends string>(name: string, allowed: readonly T[], fallback: T): T {
  const value = inject(ActivatedRoute).snapshot.queryParamMap.get(name);
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

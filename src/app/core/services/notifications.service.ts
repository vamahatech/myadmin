import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  AdminNotification,
  AlertPreferences,
  NotificationPage,
  PreferencesResponse,
  PushDevice,
  TestResult,
} from '../models/notifications.model';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

const POLL_MS = 30_000;

/**
 * The bell: recent notifications and the unread count, polled every 30 s while the
 * tab is visible (and right away when it becomes visible again). Also the API for
 * delivery preferences and Web Push devices.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/notifications`;

  readonly items = signal<AdminNotification[]>([]);
  readonly unreadCount = signal(0);
  readonly loaded = signal(false);
  readonly hasUnread = computed(() => this.unreadCount() > 0);

  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly onVisible = () => {
    if (document.visibilityState === 'visible') void this.refresh();
  };

  /** Start polling (idempotent). Called by the bell once a signed-in shell renders. */
  start(): void {
    if (this.timer || typeof window === 'undefined') return;
    void this.refresh();
    this.timer = setInterval(() => {
      if (document.visibilityState === 'visible') void this.refresh();
    }, POLL_MS);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  /** Stop polling and forget everything (sign-out). */
  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    document.removeEventListener('visibilitychange', this.onVisible);
    this.items.set([]);
    this.unreadCount.set(0);
    this.loaded.set(false);
  }

  async refresh(): Promise<void> {
    try {
      const page = await firstValueFrom(this.list());
      this.items.set(page.items);
      this.unreadCount.set(page.unreadCount);
      this.loaded.set(true);
    } catch {
      // Keep what we have; the next poll retries.
    }
  }

  /** Mark some (or, with no ids, all) read; updates the bell immediately. */
  async markRead(ids: string[] = []): Promise<void> {
    const now = new Date().toISOString();
    const hit = (n: AdminNotification) => !n.readAt && (!ids.length || ids.includes(n.id));
    const changed = this.items().filter(hit).length;
    this.items.update((list) => list.map((n) => (hit(n) ? { ...n, readAt: now } : n)));
    this.unreadCount.update((c) => (ids.length ? Math.max(0, c - changed) : 0));
    try {
      await firstValueFrom(this.http.post(`${this.base}/read`, ids.length ? { ids } : {}));
    } catch {
      void this.refresh();
    }
  }

  list(limit = 30): Observable<NotificationPage> {
    return this.http.get<ApiResponse<NotificationPage>>(`${this.base}?limit=${limit}`).pipe(map((r) => r.data));
  }

  preferences(): Observable<PreferencesResponse> {
    return this.http.get<ApiResponse<PreferencesResponse>>(`${this.base}/preferences`).pipe(map((r) => r.data));
  }

  savePreferences(prefs: AlertPreferences): Observable<PreferencesResponse> {
    return this.http.put<ApiResponse<PreferencesResponse>>(`${this.base}/preferences`, prefs).pipe(map((r) => r.data));
  }

  registerDevice(sub: PushSubscriptionJSON): Observable<PushDevice> {
    return this.http.post<ApiResponse<PushDevice>>(`${this.base}/push/subscriptions`, sub).pipe(map((r) => r.data));
  }

  removeDevice(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/push/subscriptions/${id}`);
  }

  sendTest(): Observable<TestResult> {
    return this.http.post<ApiResponse<TestResult>>(`${this.base}/test`, {}).pipe(map((r) => r.data));
  }
}

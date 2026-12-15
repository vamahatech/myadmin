import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  AppEventsSummary,
  AppEventsTimeseries,
  EventBreakdown,
  RetentionReport,
} from '../../models/app-events.model';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

/**
 * Admin-only in-app usage analytics (structure-only events, no IP/geo — see
 * event-schemas.ts in the backend). Same shape as AnalyticsService: the auth
 * interceptor adds the Bearer token automatically.
 */
@Injectable({ providedIn: 'root' })
export class AppEventsService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  summary(appSlug: string, days = 30, from?: string, to?: string): Observable<AppEventsSummary> {
    const query = from && to ? `from=${from}&to=${to}` : `days=${days}`;
    return this.http
      .get<ApiResponse<AppEventsSummary>>(
        `${this.base}/apps/${appSlug}/events/summary?${query}`,
      )
      .pipe(map((res) => res.data));
  }

  timeseries(appSlug: string, days = 30, from?: string, to?: string): Observable<AppEventsTimeseries> {
    const query = from && to ? `from=${from}&to=${to}` : `days=${days}`;
    return this.http
      .get<ApiResponse<AppEventsTimeseries>>(
        `${this.base}/apps/${appSlug}/events/timeseries?${query}`,
      )
      .pipe(map((res) => res.data));
  }

  /** Weekly cohorts with D1/D7/D30. excludeVersions drops installs that ran a test build. */
  retention(appSlug: string, weeks = 8, excludeVersions = ''): Observable<RetentionReport> {
    const query = `weeks=${weeks}&excludeVersions=${encodeURIComponent(excludeVersions)}`;
    return this.http
      .get<ApiResponse<RetentionReport>>(`${this.base}/apps/${appSlug}/events/retention?${query}`)
      .pipe(map((res) => res.data));
  }

  eventBreakdown(appSlug: string, event: string, days = 30): Observable<EventBreakdown> {
    return this.http
      .get<ApiResponse<EventBreakdown>>(
        `${this.base}/apps/${appSlug}/events/${event}/breakdown?days=${days}`,
      )
      .pipe(map((res) => res.data));
  }
}

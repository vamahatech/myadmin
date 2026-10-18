import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { CrossAppOverview, ServiceHealthReport } from '../models/overview.model';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

/** The command-center Home's data: cross-app KPIs + attention, and backend health. */
@Injectable({ providedIn: 'root' })
export class OverviewApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  /** `refresh` skips the backend's 60 s per-admin cache. */
  getOverview(refresh = false): Observable<CrossAppOverview> {
    return this.http
      .get<ApiResponse<CrossAppOverview>>(`${this.base}/overview${refresh ? '?refresh=1' : ''}`)
      .pipe(map((r) => r.data));
  }

  getServiceHealth(): Observable<ServiceHealthReport> {
    return this.http
      .get<ApiResponse<ServiceHealthReport>>(`${this.base}/health/services`)
      .pipe(map((r) => r.data));
  }
}

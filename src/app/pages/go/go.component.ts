import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { overviewRoute } from '../../core/models/overview-links';

/**
 * /go?app=verdiq&module=submissions&status=pending — the target of alert emails and
 * Web Push notifications. Backends only know { app, module, query }; this resolves it
 * to a page through the app registry and replaces itself in history.
 */
@Component({
  selector: 'app-go',
  standalone: true,
  template: `<p class="p-6 text-sm text-text2">Opening…</p>`,
})
export class GoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const params = { ...this.route.snapshot.queryParams } as Record<string, string>;
    const { app = '', module = '', ...query } = params;
    const target = overviewRoute(app, { module, query });
    void this.router.navigate([target.path], { queryParams: target.query, replaceUrl: true });
  }
}

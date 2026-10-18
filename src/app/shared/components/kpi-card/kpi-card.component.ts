import { Component, computed, input } from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IconComponent, IconName } from '../icon/icon.component';
import { deltaPct } from '../../../core/models/overview-links';

/**
 * The `.kpi` card as a component: label, tinted icon + value, footer with a delta chip
 * against the previous period (only when `prev` is given and comparable) and a note.
 * With `link`, the whole card navigates (e.g. to the filtered list behind the number).
 */
@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [DecimalPipe, NgTemplateOutlet, RouterLink, IconComponent],
  template: `
    <ng-template #body>
      <p class="kpi__label">{{ label() }}</p>
      <div class="kpi__body">
        <span class="kpi__icon"><app-icon [name]="icon()" [size]="20" /></span>
        <p class="kpi__value">{{ value() | number }}{{ capped() ? '+' : '' }}</p>
      </div>
      @if (delta() !== null || note()) {
        <div class="kpi__foot">
          @if (delta(); as d) {
            <span class="stat__delta" [class.up]="d > 0" [class.down]="d < 0">{{ d > 0 ? '+' : '' }}{{ d }}%</span>
          } @else if (delta() === 0) {
            <span class="stat__delta">0%</span>
          }
          <span>{{ note() }}</span>
        </div>
      }
    </ng-template>

    @if (link(); as path) {
      <a class="kpi kpi--link" [routerLink]="path" [queryParams]="query()" [style.--kpi-color]="color()">
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <div class="kpi" [style.--kpi-color]="color()">
        <ng-container [ngTemplateOutlet]="body" />
      </div>
    }
  `,
  host: { class: 'contents' },
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  /** Same metric one period earlier; null hides the delta. */
  readonly prev = input<number | null>(null);
  readonly icon = input<IconName>('bar-chart');
  /** CSS colour for the icon tint, e.g. 'var(--color-blue)'. */
  readonly color = input('var(--color-primary)');
  /** Footer text; defaults to the previous value when there is one. */
  readonly footer = input<string | null>(null);
  readonly capped = input(false);
  readonly link = input<string | null>(null);
  readonly query = input<Record<string, string>>({});

  readonly delta = computed(() => deltaPct(this.value(), this.prev()));
  readonly note = computed(() => {
    const f = this.footer();
    if (f) return f;
    const p = this.prev();
    return p === null ? '' : `Previous period: ${p.toLocaleString()}`;
  });
}

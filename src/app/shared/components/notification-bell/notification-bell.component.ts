import { Component, ElementRef, HostListener, OnInit, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { NotificationsService } from '../../../core/services/notifications.service';
import { AdminNotification } from '../../../core/models/notifications.model';
import { findApp } from '../../../core/models/app-registry.model';
import { overviewRoute } from '../../../core/models/overview-links';
import { IconComponent, IconName } from '../icon/icon.component';

/**
 * Header bell: unread count, and a panel with recent alerts. Opening an item marks it
 * read and goes to the page behind it. Same disclosure pattern as the account menu
 * (closes on Escape, outside click or choosing an item).
 */
@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [DatePipe, RouterLink, IconComponent],
  host: { class: 'relative block' },
  template: `
    <button
      #trigger
      type="button"
      (click)="toggle()"
      [attr.aria-expanded]="open()"
      aria-controls="notification-panel"
      aria-haspopup="true"
      [attr.aria-label]="store.unreadCount() ? 'Notifications, ' + store.unreadCount() + ' unread' : 'Notifications'"
      class="icon-btn relative w-11 h-11">
      <app-icon name="bell" />
      @if (store.unreadCount() > 0) {
        <span class="bell-badge" aria-hidden="true">{{ store.unreadCount() > 99 ? '99+' : store.unreadCount() }}</span>
      }
    </button>

    @if (open()) {
      <div id="notification-panel" role="region" aria-label="Notifications"
        class="fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem] z-40 rounded-xl border border-border bg-card shadow-md overflow-hidden">
        <div class="flex items-center justify-between gap-2 px-4 py-3 border-b border-border">
          <p class="text-sm font-semibold">Notifications</p>
          @if (store.hasUnread()) {
            <button type="button" class="text-xs font-medium text-primary hover:underline" (click)="store.markRead()">Mark all read</button>
          }
        </div>

        @if (!store.loaded()) {
          <p class="px-4 py-6 text-sm text-text2">Loading…</p>
        } @else if (store.items().length === 0) {
          <div class="px-4 py-8 text-center">
            <p class="text-sm font-medium">You're all caught up</p>
            <p class="mt-1 text-xs text-text2">Alerts about outages, errors and waiting queues show up here.</p>
          </div>
        } @else {
          <ul class="max-h-[60vh] overflow-y-auto divide-y divide-border">
            @for (n of store.items(); track n.id) {
              <li>
                <button type="button" class="notif-row" [class.is-unread]="!n.readAt" [attr.data-severity]="n.severity" (click)="go(n)">
                  <span class="notif-row__icon" aria-hidden="true"><app-icon [name]="icon(n)" [size]="16" /></span>
                  <span class="min-w-0 flex-1 text-left">
                    <span class="block text-sm leading-5" [class.font-semibold]="!n.readAt">{{ n.title }}</span>
                    <span class="block text-xs text-text2 tabular-nums" [title]="n.createdAt | date: 'medium'">
                      {{ appName(n) }} · {{ n.createdAt | date: 'd MMM, h:mm a' }}
                    </span>
                  </span>
                  @if (!n.readAt) { <span class="notif-row__dot" aria-label="Unread"></span> }
                </button>
              </li>
            }
          </ul>
        }

        <div class="px-4 py-2.5 border-t border-border text-right">
          <a routerLink="/settings" fragment="notifications" class="text-xs font-medium text-primary hover:underline" (click)="close()">Notification settings</a>
        </div>
      </div>
    }
  `,
})
export class NotificationBellComponent implements OnInit {
  readonly store = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  readonly open = signal(false);

  ngOnInit(): void {
    this.store.start();
  }

  toggle(): void {
    this.open.update((v) => !v);
    if (this.open()) void this.store.refresh();
  }

  close(returnFocus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close(true);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  go(n: AdminNotification): void {
    if (!n.readAt) void this.store.markRead([n.id]);
    this.close();
    const r = n.app ? overviewRoute(n.app, n.link ?? undefined) : { path: '/', query: {} };
    void this.router.navigate([r.path], { queryParams: r.query });
  }

  appName(n: AdminNotification): string {
    return n.app ? (findApp(n.app)?.name ?? n.app) : 'Console';
  }

  icon(n: AdminNotification): IconName {
    if (n.severity === 'info') return n.alertKey.startsWith('service:') ? 'check-circle' : 'info';
    return 'alert-triangle';
  }
}

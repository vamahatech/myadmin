import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NotificationsService } from '../../../core/services/notifications.service';
import { PushDeviceService, PushSupport } from '../../../core/services/push-device.service';
import { ToastService } from '../../../core/services/toast.service';
import { AlertPreferences, MinSeverity, PreferencesResponse } from '../../../core/models/notifications.model';
import { IconComponent } from '../../../shared/components/icon/icon.component';

/**
 * Settings › Notifications: email and push on/off with a minimum severity, push on this
 * device (permission + subscription), the admin's registered devices, and a test send.
 * The bell always gets every alert; these only control the extra channels.
 */
@Component({
  selector: 'app-notification-settings',
  standalone: true,
  imports: [DatePipe, FormsModule, IconComponent],
  templateUrl: './notification-settings.component.html',
})
export class NotificationSettingsComponent implements OnInit {
  private readonly api = inject(NotificationsService);
  private readonly pushDevice = inject(PushDeviceService);
  private readonly toast = inject(ToastService);

  readonly data = signal<PreferencesResponse | null>(null);
  readonly error = signal(false);
  readonly saving = signal(false);
  readonly enabling = signal(false);
  readonly testing = signal(false);
  /** Push is on for this very browser. */
  readonly onThisDevice = signal(false);
  readonly support: PushSupport = this.pushDevice.support();
  readonly permission = this.pushDevice.permission;

  readonly severityOptions: { value: MinSeverity; label: string }[] = [
    { value: 'critical', label: 'Critical only' },
    { value: 'warning', label: 'Critical and warnings' },
  ];

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      this.data.set(await firstValueFrom(this.api.preferences()));
      this.error.set(false);
      this.onThisDevice.set(!!(await this.pushDevice.currentEndpoint()) && this.permission() === 'granted');
    } catch {
      this.error.set(true);
    }
  }

  async save(patch: Partial<AlertPreferences>): Promise<void> {
    const d = this.data();
    if (!d) return;
    const next: AlertPreferences = {
      email: d.email,
      emailMinSeverity: d.emailMinSeverity,
      push: d.push,
      pushMinSeverity: d.pushMinSeverity,
      ...patch,
    };
    this.data.set({ ...d, ...next });
    this.saving.set(true);
    try {
      this.data.set(await firstValueFrom(this.api.savePreferences(next)));
      this.toast.success('Notification settings saved.');
    } catch {
      this.data.set(d);
      this.toast.error('Could not save notification settings.');
    } finally {
      this.saving.set(false);
    }
  }

  async enablePush(): Promise<void> {
    const key = this.data()?.pushPublicKey;
    if (!key) return;
    this.enabling.set(true);
    try {
      const result = await this.pushDevice.enable(key);
      if (result === 'denied') {
        this.toast.error('Notifications are blocked for this site. Allow them in the browser settings, then try again.');
      } else {
        this.toast.success('Push notifications are on for this device.');
        if (!this.data()?.push) await this.save({ push: true });
        await this.load();
      }
    } catch {
      this.toast.error('Could not turn on push for this device.');
    } finally {
      this.enabling.set(false);
    }
  }

  async removeDevice(id: string): Promise<void> {
    try {
      await firstValueFrom(this.api.removeDevice(id));
      // If it was this browser, stop its subscription too.
      if (this.onThisDevice() && this.data()?.devices.length === 1) await this.pushDevice.disableHere();
      this.toast.success('Device removed.');
      await this.load();
    } catch {
      this.toast.error('Could not remove that device.');
    }
  }

  async sendTest(): Promise<void> {
    this.testing.set(true);
    try {
      const r = await firstValueFrom(this.api.sendTest());
      const parts = ['the bell'];
      if (r.email) parts.push('email');
      if (r.push) parts.push(`${r.push} push${r.push === 1 ? '' : 'es'}`);
      this.toast.success(`Test sent to ${parts.join(', ')}.`);
      void this.api.refresh();
    } catch {
      this.toast.error('Could not send a test alert. Try again in a minute.');
    } finally {
      this.testing.set(false);
    }
  }
}

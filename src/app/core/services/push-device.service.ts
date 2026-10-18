import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { NotificationsService } from './notifications.service';

export type PushSupport =
  /** Works here. */
  | 'supported'
  /** iPhone/iPad Safari: only after "Add to Home Screen" (iOS 16.4+). */
  | 'needs-install'
  | 'unsupported';

/**
 * This browser's Web Push: is it possible, is it on, and turning it on/off. Uses
 * /push-sw.js (notifications only, no caching) and the server's VAPID public key.
 */
@Injectable({ providedIn: 'root' })
export class PushDeviceService {
  private readonly api = inject(NotificationsService);

  readonly permission = signal<NotificationPermission | 'unsupported'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );

  support(): PushSupport {
    if (typeof window === 'undefined') return 'unsupported';
    const hasApis = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (ios && !standalone) return 'needs-install';
    return hasApis ? 'supported' : 'unsupported';
  }

  /** The current browser's subscription endpoint, if push is on here. */
  async currentEndpoint(): Promise<string | null> {
    if (this.support() !== 'supported') return null;
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    return sub?.endpoint ?? null;
  }

  /**
   * Ask permission, subscribe with the server's key and register the device.
   * Must be called from a click (browsers require a user gesture for the prompt).
   */
  async enable(publicKey: string): Promise<'enabled' | 'denied'> {
    const permission = await Notification.requestPermission();
    this.permission.set(permission);
    if (permission !== 'granted') return 'denied';
    const reg = await navigator.serviceWorker.register('/push-sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }
    await firstValueFrom(this.api.registerDevice(sub.toJSON()));
    return 'enabled';
  }

  /** Unsubscribe this browser (the server row is removed separately by id). */
  async disableHere(): Promise<void> {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    await sub?.unsubscribe();
  }
}

/** VAPID keys are URL-safe base64; PushManager wants raw bytes. */
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

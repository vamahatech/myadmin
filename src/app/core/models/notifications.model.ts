// Shapes of vamaha-backend /notifications (the bell, preferences, push devices).
// Mirrors src/modules/alerts/notifications.service.ts.
import type { AttentionSeverity, OverviewLink } from './overview.model';

export interface AdminNotification {
  id: string;
  /** App id, or null for console-wide notices (e.g. a backend serving two apps). */
  app: string | null;
  alertKey: string;
  severity: AttentionSeverity;
  title: string;
  link: OverviewLink | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: AdminNotification[];
  unreadCount: number;
}

export type MinSeverity = 'critical' | 'warning';

export interface AlertPreferences {
  email: boolean;
  emailMinSeverity: MinSeverity;
  push: boolean;
  pushMinSeverity: MinSeverity;
}

export interface PushDevice {
  id: string;
  device: string | null;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface PreferencesResponse extends AlertPreferences {
  /** False when the server has no SMTP (email would only be logged). */
  emailAvailable: boolean;
  /** VAPID public key, or null when Web Push isn't configured on the server. */
  pushPublicKey: string | null;
  devices: PushDevice[];
}

export interface TestResult {
  bell: number;
  email: number;
  push: number;
}

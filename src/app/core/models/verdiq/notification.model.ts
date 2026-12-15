// Shapes of verdiq-backend /admin/notifications/* (routes/admin/notifications.ts).

export type NotificationCategory = 'safety' | 'contribution' | 'milestone' | 'getting_started' | 'tips' | 'updates';
export type NotificationStatus = 'queued' | 'deferred' | 'sent' | 'failed' | 'suppressed';

export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  safety: 'Safety alert',
  contribution: 'Contribution',
  milestone: 'Child milestone',
  getting_started: 'Getting started',
  tips: 'Weekly tip',
  updates: 'Updates / win-back',
};

export const SUPPRESS_LABEL: Record<string, string> = {
  opted_out: 'Opted out',
  weekly_cap: 'Weekly cap (3)',
  no_device: 'No device',
  expired: 'Expired',
  cancelled: 'Campaign cancelled',
};

export interface NotificationRow {
  id: string;
  category: NotificationCategory;
  template_key: string;
  title: string;
  body: string;
  locale: string;
  route: string | null;
  status: NotificationStatus;
  suppress_reason: string | null;
  error: string | null;
  device_count: number | null;
  campaign_id: string | null;
  scheduled_for: string;
  sent_at: string | null;
  opened_at: string | null;
  created_at: string;
  user_id: string;
  user_email: string;
}

export interface NotificationList {
  rows: NotificationRow[];
  counts: Record<NotificationStatus, number>;
  total: number;
}

export interface NotificationQuery {
  category?: NotificationCategory;
  status?: NotificationStatus;
  email?: string;
  campaignId?: string;
  limit?: number;
  offset?: number;
}

export interface CategoryEngagement {
  category: NotificationCategory;
  sent: number;
  opened: number;
  openRatePct: number | null;
  medianMinutesToOpen: number | null;
  scanned24h: number;
  scan24hPct: number | null;
  engaged48h: number;
  engaged48hPct: number | null;
  optedOut24h: number;
  optOut24hPct: number | null;
}

export interface NotificationKpis {
  days: 7 | 30 | 90;
  generatedAt: string;
  reach: {
    users: number;
    active7: number;
    pushEnabled7: number;
    pushReachPct: number | null;
    activeDevices: number;
    permission: Partial<Record<'granted' | 'denied' | 'unknown', number>>;
    optOutsByCategory: Partial<Record<NotificationCategory, number>>;
  };
  delivery: {
    byStatus: Record<NotificationStatus, number>;
    successPct: number | null;
    suppressedByReason: Record<string, number>;
    invalidTokens: number;
  };
  engagement: CategoryEngagement[];
  fatigue: { avgPerUserWeek: number; p95PerUserWeek: number; usersHitCap: number };
  series: { day: string; sent: number; opened: number }[];
}

export interface Localized {
  en: string;
  hi?: string;
  te?: string;
}

export type CampaignCategory = 'tips' | 'updates' | 'safety';
export type CampaignStatus = 'draft' | 'scheduled' | 'expanding' | 'done' | 'cancelled';

export interface Audience {
  type: 'all' | 'age_band' | 'inactive';
  ageBand?: 'under_2' | '2_to_5';
  inactiveDays?: number;
}

export interface Campaign {
  id: string;
  category: CampaignCategory;
  title: Localized;
  body: Localized;
  route: string | null;
  audience: Audience;
  status: CampaignStatus;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
  expanded_at: string | null;
  recipient_count: number | null;
  created_by_email: string | null;
  sent?: number;
  opened?: number;
  audienceSize?: number;
}

export interface CampaignInput {
  category: CampaignCategory;
  title: Localized;
  body: Localized;
  route?: string | null;
  audience: Audience;
}

export interface JobRun {
  id?: string;
  job: string;
  started_at: string;
  finished_at: string | null;
  status: 'running' | 'ok' | 'failed' | 'skipped_locked';
  stats: Record<string, number | string> | null;
  error: string | null;
}

export interface JobHealth {
  name: string;
  schedule: string;
  description: string;
  lastRun: JobRun | null;
  failures24h: number;
  healthy: boolean;
  stale: boolean;
}

export interface JobsReport {
  pushConfigured: boolean;
  jobs: JobHealth[];
}

export interface UserNotificationDetail {
  user: {
    id: string;
    email: string;
    display_name: string | null;
    locale: string;
    timezone: string;
    notif_permission: 'granted' | 'denied' | 'unknown';
    last_seen_at: string | null;
    created_at: string;
  };
  devices: {
    id: string;
    token: string;
    platform: string;
    app_version: string | null;
    locale: string | null;
    created_at: string;
    last_seen_at: string;
    disabled_at: string | null;
    disabled_reason: string | null;
  }[];
  prefs: { category: NotificationCategory; enabled: boolean; updated_at: string }[];
  notifications: Pick<
    NotificationRow,
    'id' | 'category' | 'template_key' | 'title' | 'status' | 'suppress_reason' | 'error' | 'scheduled_for' | 'sent_at' | 'opened_at' | 'created_at'
  >[];
}

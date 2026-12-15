// Shapes of verdiq-backend /admin/recognition/* (routes/admin/recognition.ts).

export type BadgeKey = 'founding_parent' | 'label_detective' | 'helping_hand' | 'fact_checker' | 'pantry_checked';

export const BADGE_LABEL: Record<BadgeKey, string> = {
  founding_parent: 'Founding Parent',
  label_detective: 'Label Detective',
  helping_hand: 'Helping Hand',
  fact_checker: 'Fact Checker',
  pantry_checked: 'Pantry Checked',
};

/** What each ladder counts, for the level table. */
export const LADDER_UNIT: Record<Exclude<BadgeKey, 'founding_parent'>, string> = {
  label_detective: 'verified products',
  helping_hand: 'checks by other parents',
  fact_checker: 'accepted reports',
  pantry_checked: 'products checked',
};

export interface FunnelWeek {
  week: string;
  submitted: number;
  approved: number;
  rejected: number;
  contributors: number;
  median_review_hours: number | null;
}

export interface RecognitionKpis {
  weeks: number;
  generatedAt: string;
  founding: { awarded: number; limit: number; remaining: number };
  ladders: Record<Exclude<BadgeKey, 'founding_parent'>, { tier: number; min: number; holders: number }[]>;
  funnel: FunnelWeek[];
  totals: { submitted: number; approved: number; approvalRatePct: number | null };
  queue: { pending: number; oldestHours: number; trustedPending: number };
  reach: { active7: number; contributing: number; contributingPct: number | null };
  approvalsFromHolders30d: { approved: number; byHolders: number; pct: number | null };
  shares: { last7: number; last30: number; total: number };
}

export interface BadgeRef {
  key: BadgeKey;
  tier: number;
  number: number | null;
}

export interface Contributor {
  id: string;
  email: string;
  display_name: string | null;
  verified: number;
  pending: number;
  checks_by_others: number;
  accepted_reports: number;
  badges: BadgeRef[];
  trusted: boolean;
}

export interface BadgeAward extends BadgeRef {
  awarded_at: string;
  seen_at: string | null;
  user_id: string;
  email: string;
}

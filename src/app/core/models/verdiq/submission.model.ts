// Crowdsourced product submission — shapes for /admin/submissions.

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

// A label photo the parent submitted. `url` is a short-lived pre-signed S3 GET
// URL minted by the backend on read (it expires ~15 min).
export interface SubmissionImage {
  kind: 'ingredients' | 'front' | 'back' | 'barcode' | 'nutrition';
  url: string;
}

export interface Submission {
  id: string;
  barcode: string | null;
  name: string | null;
  brand: string | null;
  weight: string | null;
  category: string | null;
  ingredients: string | null;
  note: string | null;
  status: SubmissionStatus;
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  submitter_email: string | null;
  /** Distinct products from this parent an admin already approved. */
  submitter_verified?: number;
  /** 10+ verified: the backend lists their pending submissions first. */
  submitter_trusted?: boolean;
  /** What the phone's camera read before the parent edited it (null = typed by hand). */
  ocr_raw?: string | null;
  ingredients_edited?: boolean | null;
  /** 0–1 vs the catalog's label for this barcode; low = possible new recipe. */
  label_similarity?: number | null;
  catalog_ingredients?: string | null;
  possible_reformulation?: boolean;
  images?: SubmissionImage[];
}

export interface SubmissionList {
  rows: Submission[];
  counts: { pending: number; approved: number; rejected: number };
}

/** The AI's structured reading of a label (verdiq-backend Extraction). */
export interface Extraction {
  ingredients: string[];
  insCodes: string[];
  allergens: string[];
  hasAddedSugar: boolean;
  hasAddedSalt: boolean;
  addedSugarEnergyPercent: number | null;
  sodiumMgPer100: number | null;
}

/** GET /admin/submissions/:id/analysis */
export interface SubmissionAnalysis {
  possibleReformulation: boolean;
  analysis: {
    runId: string;
    extraction: Extraction;
    correction: { extraction: Extraction; changed: Record<string, { from: unknown; to: unknown }> } | null;
  } | null;
  verdicts: { age_band: string; verdict: string; reason: string; rule_version: string | null }[];
}

export interface ApproveResult {
  verdicts: Record<string, string> | null;
  corrected: string[];
}

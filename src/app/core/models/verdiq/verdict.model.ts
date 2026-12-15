// Shapes for GET /admin/verdicts — the review queue.

export type VerdictLevel = 'OK' | 'Caution' | 'Avoid';

export interface DecodedAdditive {
  ins: string;
  name: string;
  risk: string;
  controversial: boolean;
}

export interface VerdictRow {
  barcode: string;
  age_band: string;
  verdict: VerdictLevel;
  reason: string;
  citation: string;
  flags: string[];
  additives: DecodedAdditive[];
  updated_at: string;
  product_name: string | null;
  product_brand: string | null;
  stale_days: number;
}

export interface VerdictPage {
  page: number;
  pageSize: number;
  total: number;
  rows: VerdictRow[];
}

/** GET /admin/labels/changes — a newer label that differs from the catalog's (possible new recipe). */
export interface LabelChange {
  id: string;
  barcode: string;
  name: string | null;
  catalog_text: string;
  new_text: string;
  /** 0–1 ingredient-list similarity to the catalog label. */
  similarity: number;
  seen_count: number;
  sources: string[];
  first_seen: string;
  last_seen: string;
  ingredients_updated_at: string | null;
  verdicts: { barcode: string; age_band: string; verdict: string }[];
}

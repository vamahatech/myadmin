// Shape of GET /admin/gaps — the "what needs to be added" view.

export interface GapSummary {
  totalProducts: number;
  missingNutrition: number;
  missingName: number;
  missingIngredients: number;
  scoredBarcodes: number;
  additives: number;
  missingDoubleStandard: number;
  verdictsMissingAlternatives: number;
}

export interface CategoryCoverage {
  category: string;
  products: number;
  withNutrition: number;
  coveragePct: number;
}

export interface IncompleteProduct {
  id: string;
  barcode: string | null;
  name: string | null;
  brand: string | null;
  category: string | null;
}

export interface GapsReport {
  summary: GapSummary;
  byCategory: CategoryCoverage[];
  missingNutritionSample: IncompleteProduct[];
}

// ── Target product list (GET /admin/targets) ─────────────────────────────
// Coverage = a cached verdict for BOTH age bands on a product parents buy.

export type TargetStatus = 'covered' | 'unscored' | 'no_ingredients' | 'missing';

export interface TargetRow {
  id: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  priority: 1 | 2 | 3;
  source: string | null;
  note: string | null;
  created_at: string;
  in_catalog: boolean;
  catalog_name: string | null;
  has_ingredients: boolean;
  bands_scored: number;
  scans30: number;
  pending_submission: boolean;
  pending_ingest: boolean;
  status: TargetStatus;
}

export interface TargetSummary {
  total: number;
  covered: number;
  coveragePct: number | null;
  byStatus: Record<TargetStatus, number>;
  mustHave: { total: number; covered: number; pct: number | null };
  byCategory: { category: string; total: number; covered: number; pct: number | null }[];
}

export interface TargetList {
  rows: TargetRow[];
  summary: TargetSummary;
}

export interface TargetInput {
  barcode?: string | null;
  name: string;
  brand?: string | null;
  category?: string | null;
  priority?: 1 | 2 | 3;
  source?: string | null;
  note?: string | null;
}

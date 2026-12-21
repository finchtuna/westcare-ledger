/**
 * 2026 HHS Federal Poverty Guidelines (48 Contiguous States — covers NV, CA, AZ)
 * Base (1 person): $16,000; Each additional person: +$5,700
 */
export const FPL_2026_BASE = 16000;
export const FPL_2026_INCREMENT = 5700;

export function getFplThreshold(householdSize: number, multiplierPct = 100): number {
  const clampedSize = Math.max(1, Math.min(12, Math.round(householdSize)));
  const base100 = FPL_2026_BASE + (clampedSize - 1) * FPL_2026_INCREMENT;
  return Math.round(base100 * (multiplierPct / 100));
}

export function computeFplPercentage(annualIncome: number, householdSize: number): number {
  const base100 = getFplThreshold(householdSize, 100);
  if (base100 <= 0) return 0;
  return Math.round((Math.max(0, annualIncome) / base100) * 100);
}

export interface CharityEligibilityResult {
  fplPct: number;
  status: 'free' | 'discounted' | 'above_cutoff' | 'unknown';
  headline: string;
  badgeText: string;
  freeIncomeCap: number | null;
  discountIncomeCap: number | null;
}

export function evaluateCharityEligibility(params: {
  annualIncome: number;
  householdSize: number;
  freeCareFplPct: number | null;
  discountCareFplPct: number | null;
}): CharityEligibilityResult {
  const fplPct = computeFplPercentage(params.annualIncome, params.householdSize);
  const freeIncomeCap =
    params.freeCareFplPct !== null ? getFplThreshold(params.householdSize, params.freeCareFplPct) : null;
  const discountIncomeCap =
    params.discountCareFplPct !== null ? getFplThreshold(params.householdSize, params.discountCareFplPct) : null;

  if (params.freeCareFplPct !== null && fplPct <= params.freeCareFplPct) {
    return {
      fplPct,
      status: 'free',
      headline: `Likely Eligible for 100% FREE Care (≤ ${params.freeCareFplPct}% FPL)`,
      badgeText: 'Likely 100% FREE for your household',
      freeIncomeCap,
      discountIncomeCap,
    };
  }

  if (params.discountCareFplPct !== null && fplPct <= params.discountCareFplPct) {
    return {
      fplPct,
      status: 'discounted',
      headline: `Likely Eligible for Sliding-Scale Discount (≤ ${params.discountCareFplPct}% FPL)`,
      badgeText: `Likely Discounted Care (≤${params.discountCareFplPct}% FPL)`,
      freeIncomeCap,
      discountIncomeCap,
    };
  }

  if (params.freeCareFplPct !== null || params.discountCareFplPct !== null) {
    return {
      fplPct,
      status: 'above_cutoff',
      headline: `Above standard charity cutoff (${fplPct}% FPL) — Request Cash Rate / AGB Cap`,
      badgeText: `Above ${params.discountCareFplPct ?? params.freeCareFplPct}% FPL cutoff`,
      freeIncomeCap,
      discountIncomeCap,
    };
  }

  return {
    fplPct,
    status: 'unknown',
    headline: 'Policy thresholds unverified — Request Financial Assistance Application',
    badgeText: 'Check Financial Aid Policy',
    freeIncomeCap: null,
    discountIncomeCap: null,
  };
}

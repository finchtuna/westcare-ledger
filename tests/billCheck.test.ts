import { describe, it, expect } from 'vitest';
import { generateLeverageLetter } from '../src/pages/BillCheckPage';
import { HOSPITALS } from '../server/data/hospitals';
import { evaluateCharityEligibility } from '../src/lib/fpl';

describe('Bucket 5 — Hospital Detail & Bill Check Leverage Letter', () => {
  it('generates a complete §501(r) + CMS benchmark letter for Nevada hospital', () => {
    const hospital = HOSPITALS.find((h) => h.entityId === 'hosp-291313')!;
    const elig = evaluateCharityEligibility({
      annualIncome: 45000,
      householdSize: 4,
      freeCareFplPct: hospital.freeCareFplPct,
      discountCareFplPct: hospital.discountCareFplPct,
    });
    const price = hospital.prices['70551'];
    const letter = generateLeverageLetter({
      hospital,
      procedureName: price.name,
      cpt: price.cpt,
      billedAmount: 2425,
      householdSize: 4,
      annualIncome: 45000,
      fplPct: elig.fplPct,
      eligibilityHeadline: elig.headline,
      cashPrice: price.cashPrice,
      insurerMin: price.insurerMin,
      insurerMax: price.insurerMax,
    });

    expect(letter).toContain('Banner Churchill Community Hospital');
    expect(letter).toContain('136% FPL');
    expect(letter).toContain('100% FREE Care');
    expect(letter).toContain('5x your published self-pay discounted cash price of $485');
    expect(letter).not.toContain('AB 1020');
  });

  it('automatically includes California AB 1020 statutory citation for California hospitals', () => {
    const ucsf = HOSPITALS.find((h) => h.entityId === 'hosp-050454')!;
    const elig = evaluateCharityEligibility({
      annualIncome: 95000,
      householdSize: 4,
      freeCareFplPct: ucsf.freeCareFplPct,
      discountCareFplPct: ucsf.discountCareFplPct,
    });
    const letter = generateLeverageLetter({
      hospital: ucsf,
      procedureName: 'ER Visit (Urgent)',
      cpt: '99284',
      billedAmount: 4500,
      householdSize: 4,
      annualIncome: 95000,
      fplPct: elig.fplPct,
      eligibilityHeadline: elig.headline,
      cashPrice: ucsf.prices['99284'].cashPrice,
      insurerMin: ucsf.prices['99284'].insurerMin,
      insurerMax: ucsf.prices['99284'].insurerMax,
    });

    expect(letter).toContain('UCSF Medical Center');
    expect(letter).toContain('AB 1020');
    expect(letter).toContain('400% FPL');
  });
});

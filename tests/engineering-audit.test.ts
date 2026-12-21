import { describe, it, expect } from 'vitest';
import {
  buildSummary,
  buildStateCoverage,
  runLookup,
  scanBillText,
  haversineMiles,
} from '../server/app';
import { HOSPITALS } from '../server/data/hospitals';
import { CLINICS } from '../server/data/clinics';
import { PROCEDURE_CATALOG } from '../server/data/procedures';
import { ZIP_GAZETTEER, resolveZipCode } from '../server/data/zips';
import { BANKRUPTCY_DATASET } from '../server/data/bankruptcies';
import { evaluateCharityEligibility, computeFplPercentage, getFplThreshold } from '../src/lib/fpl';
import { formatCurrency, formatCompactUsd, formatCashShort, markupTier, renderStars } from '../src/lib/format';
import { generateLeverageLetter } from '../src/pages/BillCheckPage';

describe('Engineering Audit — Data Integrity & Invariants', () => {
  it('has unique IDs, CCNs, clinic IDs, and CPT codes with zero duplicates', () => {
    const hospitalIds = new Set(HOSPITALS.map((h) => h.entityId));
    expect(hospitalIds.size).toBe(HOSPITALS.length);

    const ccns = new Set(HOSPITALS.map((h) => h.ccn));
    expect(ccns.size).toBe(HOSPITALS.length);

    const clinicIds = new Set(CLINICS.map((c) => c.id));
    expect(clinicIds.size).toBe(CLINICS.length);

    const cpts = new Set(PROCEDURE_CATALOG.map((p) => p.cpt));
    expect(cpts.size).toBe(108);
  });

  it('all hospital and clinic coordinates fall within NV, CA, AZ geographic bounding box', () => {
    // Combined NV/CA/AZ lat: 31.0 to 42.5, lon: -124.6 to -109.0
    for (const h of HOSPITALS) {
      expect(h.lat, `${h.name} lat`).toBeGreaterThanOrEqual(31.0);
      expect(h.lat, `${h.name} lat`).toBeLessThanOrEqual(42.5);
      expect(h.lon, `${h.name} lon`).toBeGreaterThanOrEqual(-124.6);
      expect(h.lon, `${h.name} lon`).toBeLessThanOrEqual(-109.0);
    }
    for (const c of CLINICS) {
      expect(c.lat, `${c.name} lat`).toBeGreaterThanOrEqual(31.0);
      expect(c.lat, `${c.name} lat`).toBeLessThanOrEqual(42.5);
      expect(c.lon, `${c.name} lon`).toBeGreaterThanOrEqual(-124.6);
      expect(c.lon, `${c.name} lon`).toBeLessThanOrEqual(-109.0);
    }
  });

  it('every MRF hospital has valid, consistent pricing invariants across all 108 procedures', () => {
    for (const h of HOSPITALS) {
      if (!h.hasMrfCashPrices) {
        expect(h.procedureCount).toBe(0);
        continue;
      }
      expect(h.procedureCount).toBe(108);
      for (const proc of PROCEDURE_CATALOG) {
        const p = h.prices[proc.cpt];
        expect(p, `${h.entityId} missing ${proc.cpt}`).toBeDefined();
        expect(Number.isFinite(p.cashPrice) && p.cashPrice > 0).toBe(true);
        expect(p.grossCharge).toBeGreaterThanOrEqual(p.cashPrice);
        expect(p.insurerMin).toBeGreaterThan(0);
        expect(p.insurerMax).toBeGreaterThanOrEqual(p.insurerMin);
      }
    }
  });

  it('financial ratios (aidPerBadDebtDollar, operatingCost, billedCharges) are internally consistent', () => {
    for (const h of HOSPITALS) {
      expect(h.markupRatio).toBeGreaterThan(1.0);
      expect(h.billedChargesUsd).toBeGreaterThan(h.operatingCostUsd);
      const expectedRatio = Number((h.charityCareUsd / h.badDebtUsd).toFixed(2));
      expect(h.aidPerBadDebtDollar).toBe(expectedRatio);
    }
  });

  it('BANKRUPTCY_DATASET summary totals match the exact sum of NV + CA + AZ state rows', () => {
    const sumPetitions = BANKRUPTCY_DATASET.states.reduce((s, r) => s + r.petitionsScanned, 0);
    const sumEf = BANKRUPTCY_DATASET.states.reduce((s, r) => s + r.scheduleEfFilings, 0);
    const sumMed = BANKRUPTCY_DATASET.states.reduce((s, r) => s + r.withMedicalDebtCount, 0);
    const sumUnnamed = BANKRUPTCY_DATASET.states.reduce((s, r) => s + r.unnamedDebtUsd, 0);
    const sumNamed = BANKRUPTCY_DATASET.states.reduce((s, r) => s + r.namedDebtUsd, 0);

    expect(BANKRUPTCY_DATASET.summary.petitionsScanned).toBe(sumPetitions);
    expect(BANKRUPTCY_DATASET.summary.scheduleEfFilings).toBe(sumEf);
    expect(BANKRUPTCY_DATASET.summary.unnamedDebtUsd).toBe(sumUnnamed);
    expect(BANKRUPTCY_DATASET.summary.namedDebtUsd).toBe(sumNamed);

    const expectedMedPct = Number(((sumMed / sumEf) * 100).toFixed(1));
    expect(BANKRUPTCY_DATASET.summary.medicalDebtPct).toBe(expectedMedPct);

    const expectedUnnamedPct = Number(((sumUnnamed / (sumUnnamed + sumNamed)) * 100).toFixed(1));
    expect(BANKRUPTCY_DATASET.summary.unnamedDebtPct).toBe(expectedUnnamedPct);

    // Check creditor sums per state match state unnamed/named totals
    for (const st of BANKRUPTCY_DATASET.states) {
      const creds = BANKRUPTCY_DATASET.creditors.filter((c) => c.state === st.state);
      const credUnnamed = creds.filter((c) => c.isUnnamedCollector).reduce((s, c) => s + c.totalUsd, 0);
      const credNamed = creds.filter((c) => !c.isUnnamedCollector).reduce((s, c) => s + c.totalUsd, 0);
      expect(credUnnamed, `${st.state} unnamed creditor sum`).toBe(st.unnamedDebtUsd);
      expect(credNamed, `${st.state} named creditor sum`).toBe(st.namedDebtUsd);
    }
  });
});

describe('Engineering Audit — Search, Radius & Input Edge Cases', () => {
  it('handles messy user queries (whitespace, case, city without state, XSS strings, gibberish)', () => {
    const lv = runLookup({ q: '  las vegas , nv  ' });
    expect(lv.resolvedState).toBe('NV');
    expect(lv.hospitals.length).toBeGreaterThan(0);

    const phx = runLookup({ q: 'phoenix' });
    expect(phx.resolvedState).toBe('AZ');
    expect(phx.hospitals.length).toBeGreaterThan(0);

    const empty = runLookup({ q: '   ' });
    expect(empty.resolvedZip).toBe('89101');

    const xss = runLookup({ q: '<script>alert(1)</script>' });
    expect(xss.outOfRegionNotice).toBeDefined();
    expect(xss.hospitals.length).toBe(0);

    const invalidZip = runLookup({ q: '00000' });
    expect(invalidZip.outOfRegionNotice).toBeDefined();
    expect(invalidZip.hospitals.length).toBe(0);
  });

  it('ZIP range boundaries strictly include NV/CA/AZ and exclude neighboring states', () => {
    expect(resolveZipCode('88901')?.state).toBe('NV');
    expect(resolveZipCode('89899')?.state).toBe('NV');
    expect(resolveZipCode('90001')?.state).toBe('CA');
    expect(resolveZipCode('96199')?.state).toBe('CA');
    expect(resolveZipCode('85001')?.state).toBe('AZ');
    expect(resolveZipCode('86599')?.state).toBe('AZ');

    // Out of bounds
    expect(resolveZipCode('84999')).toBeNull(); // UT
    expect(resolveZipCode('86600')).toBeNull();
    expect(resolveZipCode('88899')).toBeNull();
    expect(resolveZipCode('89900')).toBeNull();
    expect(resolveZipCode('96200')).toBeNull();
    expect(resolveZipCode('97201')).toBeNull(); // OR
    expect(resolveZipCode('98104')).toBeNull(); // WA
  });

  it('radius expansion is monotonic (10 <= 25 <= 50 <= 100 mi) across Las Vegas, LA, and Phoenix', () => {
    for (const zip of ['89101', '90012', '85004']) {
      const r10 = runLookup({ q: zip, radius: 10 });
      const r25 = runLookup({ q: zip, radius: 25 });
      const r50 = runLookup({ q: zip, radius: 50 });
      const r100 = runLookup({ q: zip, radius: 100 });

      expect(r25.hospitals.length).toBeGreaterThanOrEqual(r10.hospitals.length);
      expect(r50.hospitals.length).toBeGreaterThanOrEqual(r25.hospitals.length);
      expect(r100.hospitals.length).toBeGreaterThanOrEqual(r50.hospitals.length);

      expect(r25.clinics.length).toBeGreaterThanOrEqual(r10.clinics.length);
      expect(r50.clinics.length).toBeGreaterThanOrEqual(r25.clinics.length);
      expect(r100.clinics.length).toBeGreaterThanOrEqual(r50.clinics.length);
    }
  });

  it('distance_asc sort orders hospitals monotonically from nearest to farthest', () => {
    const res = runLookup({ q: '90012', radius: 50, sort: 'distance_asc' });
    expect(res.hospitals.length).toBeGreaterThan(3);
    for (let i = 1; i < res.hospitals.length; i++) {
      expect(res.hospitals[i].distanceMiles!).toBeGreaterThanOrEqual(res.hospitals[i - 1].distanceMiles!);
    }
  });

  it('handles every ownership filter cleanly without crashing', () => {
    const filters = ['all', 'childrens', 'nonprofit_free', 'nonprofit_public', 'fair_price', 'for_profit'];
    for (const ownership of filters) {
      const res = runLookup({ q: 'CA', ownership });
      expect(res.hospitals.length).toBeGreaterThan(0);
    }
  });
});

describe('Engineering Audit — Bill Scanner, FPL, Formatters & Letter Edge Cases', () => {
  it('scanBillText handles synonym-only bills, HCPCS G-codes, lowercase names, and non-matching text', () => {
    const synRes = scanBillText('Invoice from ucsf medical center for knee mri total $3,200');
    expect(synRes.matchedHospitalId).toBe('hosp-050454');
    expect(synRes.detectedCpt).toBe('73721');
    expect(synRes.detectedBilledAmount).toBe(3200);
    expect(synRes.confidence).toBe('high');

    const gCodeRes = scanBillText('Mayo Clinic Phoenix G0439 wellness visit $450');
    expect(gCodeRes.matchedHospitalId).toBe('hosp-030103');
    expect(gCodeRes.detectedCpt).toBe('G0439');
    expect(gCodeRes.detectedBilledAmount).toBe(450);

    const noMatch = scanBillText('Hello world nothing medical here');
    expect(noMatch.matchedHospitalId).toBeNull();
    expect(noMatch.detectedCpt).toBeNull();
    expect(noMatch.detectedBilledAmount).toBeNull();
    expect(noMatch.confidence).toBe('low');
  });

  it('FPL calculator handles edge incomes ($0, $300k) and clamps household size safely', () => {
    expect(getFplThreshold(0, 100)).toBe(16000); // clamped to 1
    expect(getFplThreshold(1, 200)).toBe(32000);
    expect(getFplThreshold(8, 100)).toBe(55900);
    expect(computeFplPercentage(0, 4)).toBe(0);
    expect(computeFplPercentage(-5000, 4)).toBe(0);

    const zeroIncome = evaluateCharityEligibility({
      annualIncome: 0,
      householdSize: 1,
      freeCareFplPct: 200,
      discountCareFplPct: 400,
    });
    expect(zeroIncome.status).toBe('free');

    const highIncome = evaluateCharityEligibility({
      annualIncome: 300000,
      householdSize: 2,
      freeCareFplPct: 200,
      discountCareFplPct: 400,
    });
    expect(highIncome.status).toBe('above_cutoff');
  });

  it('formatting utilities produce clean display strings', () => {
    expect(formatCurrency(1480)).toBe('$1,480');
    expect(formatCompactUsd(1_550_000_000)).toBe('$1.55B');
    expect(formatCompactUsd(38_150_000)).toBe('$38.1M');
    expect(formatCompactUsd(95_000)).toBe('$95K');
    expect(formatCashShort(2000)).toBe('$2K');
    expect(formatCashShort(845)).toBe('$845');
    expect(markupTier(2.5)).toBe('low');
    expect(markupTier(3.8)).toBe('moderate');
    expect(markupTier(7.1)).toBe('high');
    expect(renderStars(4)).toBe('★★★★☆ (4/5)');
    expect(renderStars(null)).toBe('Unrated');
  });

  it('generateLeverageLetter handles hospitals without MRF cash prices cleanly', () => {
    const mesaView = HOSPITALS.find((h) => h.entityId === 'hosp-290049')!;
    expect(mesaView.hasMrfCashPrices).toBe(false);
    const letter = generateLeverageLetter({
      hospital: mesaView,
      procedureName: 'ER Visit (Urgent)',
      cpt: '99284',
      billedAmount: 3100,
      householdSize: 3,
      annualIncome: 48000,
      fplPct: 175,
      eligibilityHeadline: 'Likely Eligible for 100% FREE Care (≤ 200% FPL)',
      cashPrice: null,
      insurerMin: null,
      insurerMax: null,
    });
    expect(letter).toContain('Mesa View Regional Hospital');
    expect(letter).toContain('ITEMIZED CPT AUDIT');
    expect(letter).not.toContain('NaN');
    expect(letter).not.toContain('Infinity');
  });

  it('summary and state coverage agree on every count', () => {
    const summary = buildSummary();
    const states = buildStateCoverage();
    expect(states.reduce((s, r) => s + r.hospitalsTotal, 0)).toBe(summary.totalHospitals);
    expect(states.reduce((s, r) => s + r.clinics340b, 0)).toBe(summary.totalClinics);
    expect(states.reduce((s, r) => s + r.hospitalsWithMrf, 0)).toBe(summary.hospitalsWithMrf);
    expect(states.reduce((s, r) => s + r.hospitalsWith501rPdf, 0)).toBe(summary.hospitalsWithVerified501r);
    expect(ZIP_GAZETTEER.every((z) => ['NV', 'CA', 'AZ'].includes(z.state))).toBe(true);
    expect(haversineMiles(36.1716, -115.1391, 36.1716, -115.1391)).toBe(0);
  });
});

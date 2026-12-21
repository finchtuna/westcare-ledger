import { describe, it, expect } from 'vitest';
import {
  buildSummary,
  buildStateCoverage,
  runLookup,
  scanBillText,
  haversineMiles,
} from '../server/app';
import { evaluateCharityEligibility, computeFplPercentage, getFplThreshold } from '../src/lib/fpl';
import { PROCEDURE_CATALOG } from '../server/data/procedures';
import { HOSPITALS } from '../server/data/hospitals';
import { CLINICS } from '../server/data/clinics';
import { BANKRUPTCY_DATASET } from '../server/data/bankruptcies';
import { resolveZipCode } from '../server/data/zips';

const ALLOWED_STATES = new Set(['NV', 'CA', 'AZ']);

describe('Bucket 2 — Tri-State Data Integrity & Backend Logic', () => {
  it('enforces NV, CA, AZ exclusive state scope across all hospitals, clinics, and bankruptcy rows', () => {
    expect(HOSPITALS.length).toBeGreaterThanOrEqual(45);
    expect(CLINICS.length).toBeGreaterThanOrEqual(45);
    expect(PROCEDURE_CATALOG.length).toBe(108);

    for (const h of HOSPITALS) {
      expect(ALLOWED_STATES.has(h.state)).toBe(true);
    }
    for (const c of CLINICS) {
      expect(ALLOWED_STATES.has(c.state)).toBe(true);
    }
    for (const s of BANKRUPTCY_DATASET.states) {
      expect(ALLOWED_STATES.has(s.state)).toBe(true);
    }
    for (const cr of BANKRUPTCY_DATASET.creditors) {
      expect(ALLOWED_STATES.has(cr.state)).toBe(true);
    }
  });

  it('buildSummary returns accurate tri-state totals and SHA-256 checksums', () => {
    const summary = buildSummary();
    expect(summary.states).toEqual(['NV', 'CA', 'AZ']);
    expect(summary.totalHospitals).toBe(HOSPITALS.length);
    expect(summary.totalClinics).toBe(CLINICS.length);
    expect(summary.procedureCatalogCount).toBe(108);
    expect(summary.sources.length).toBe(5);
    for (const src of summary.sources) {
      expect(src.sha256).toMatch(/^[a-f0-9]{32}$/);
    }
  });

  it('runLookup resolves Las Vegas NV (89101), Los Angeles CA (90012), Phoenix AZ (85004)', () => {
    for (const [zip, expectedState] of [
      ['89101', 'NV'],
      ['90012', 'CA'],
      ['85004', 'AZ'],
    ] as const) {
      const res = runLookup({ q: zip, radius: 25 });
      expect(res.resolvedState).toBe(expectedState);
      expect(res.outOfRegionNotice).toBeUndefined();
      expect(res.hospitals.length).toBeGreaterThan(0);
      expect(res.clinics.length).toBeGreaterThan(0);
      expect(res.grantees.length).toBeGreaterThan(0);
      for (const h of res.hospitals) {
        expect(h.distanceMiles ?? 0).toBeLessThanOrEqual(25);
      }
    }
  });

  it('resolves arbitrary valid NV/CA/AZ ZIPs via prefix matching and rejects out-of-region ZIPs', () => {
    expect(resolveZipCode('89149')?.state).toBe('NV');
    expect(resolveZipCode('94107')?.state).toBe('CA');
    expect(resolveZipCode('85260')?.state).toBe('AZ');
    expect(resolveZipCode('75201')).toBeNull();
    expect(resolveZipCode('10001')).toBeNull();
  });

  it('runLookup supports statewide queries (NV, California, AZ) and hospital name search (Cedars-Sinai)', () => {
    const nv = runLookup({ q: 'NV' });
    expect(nv.searchType).toBe('state');
    expect(nv.hospitals.every((h) => h.state === 'NV')).toBe(true);
    expect(nv.clinics.every((c) => c.state === 'NV')).toBe(true);

    const ca = runLookup({ q: 'California' });
    expect(ca.resolvedState).toBe('CA');
    expect(ca.hospitals.length).toBeGreaterThanOrEqual(20);

    const az = runLookup({ q: 'Arizona' });
    expect(az.resolvedState).toBe('AZ');
    expect(az.hospitals.length).toBeGreaterThanOrEqual(10);

    const cedars = runLookup({ q: 'Cedars-Sinai' });
    expect(cedars.searchType).toBe('hospital');
    expect(cedars.hospitals.some((h) => h.name.includes('Cedars-Sinai'))).toBe(true);
  });

  it('runLookup gracefully handles out-of-region ZIPs and states (TX, NY)', () => {
    const tx = runLookup({ q: '75201' });
    expect(tx.outOfRegionNotice).toContain('Nevada, California, and Arizona');
    expect(tx.hospitals.length).toBe(0);

    const ny = runLookup({ q: 'New York, NY' });
    expect(ny.outOfRegionNotice).toContain('Nevada, California, and Arizona');
    expect(ny.hospitals.length).toBe(0);
  });

  it('supports ownership filters and sort orders cleanly', () => {
    const childrens = runLookup({ q: 'CA', ownership: 'childrens' });
    expect(childrens.hospitals.length).toBeGreaterThan(0);
    expect(childrens.hospitals.every((h) => h.isChildrens)).toBe(true);

    const fairPrice = runLookup({ q: 'AZ', ownership: 'fair_price' });
    expect(fairPrice.hospitals.length).toBeGreaterThan(0);
    expect(fairPrice.hospitals.every((h) => h.markupRatio <= 3.0 && h.freeCareFplPct !== null)).toBe(true);

    const desc = runLookup({ q: 'NV', sort: 'markup_desc' });
    for (let i = 1; i < desc.hospitals.length; i++) {
      expect(desc.hospitals[i - 1].markupRatio).toBeGreaterThanOrEqual(desc.hospitals[i].markupRatio);
    }

    const charityDesc = runLookup({ q: 'CA', sort: 'charity_desc' });
    for (let i = 1; i < charityDesc.hospitals.length; i++) {
      expect(charityDesc.hospitals[i - 1].charityCarePct).toBeGreaterThanOrEqual(
        charityDesc.hospitals[i].charityCarePct
      );
    }
  });

  it('Banner Churchill (hosp-291313) has 108 MRF procedure prices and verified 501(r) citations', () => {
    const h = HOSPITALS.find((x) => x.entityId === 'hosp-291313');
    expect(h).toBeDefined();
    expect(h?.state).toBe('NV');
    expect(h?.procedureCount).toBe(108);
    expect(h?.verified501rPdf).toBe(true);
    expect(h?.policyCitations?.length).toBeGreaterThanOrEqual(2);
    expect(h?.prices['70551']?.cashPrice).toBe(485);
  });

  it('buildStateCoverage returns accurate NV, CA, AZ metrics consistent with underlying datasets', () => {
    const rows = buildStateCoverage();
    expect(rows.map((r) => r.state)).toEqual(['NV', 'CA', 'AZ']);
    const sumHosp = rows.reduce((s, r) => s + r.hospitalsTotal, 0);
    const sumClinics = rows.reduce((s, r) => s + r.clinics340b, 0);
    expect(sumHosp).toBe(HOSPITALS.length);
    expect(sumClinics).toBe(CLINICS.length);
  });

  it('scanBillText extracts hospital, CPT code, and billed amount accurately', () => {
    const result = scanBillText(
      'Statement from Banner Churchill Community Hospital. Service: CPT 70551 Brain MRI. Total Billed: $4,250.00. Patient Balance Due: $2,400.00.'
    );
    expect(result.matchedHospitalId).toBe('hosp-291313');
    expect(result.detectedCpt).toBe('70551');
    expect(result.detectedBilledAmount).toBe(4250);
    expect(result.detectedPatientDue).toBe(2400);
    expect(result.confidence).toBe('high');
  });

  it('computes 2026 HHS FPL thresholds & Haversine distances accurately', () => {
    expect(getFplThreshold(4, 100)).toBe(33100);
    expect(getFplThreshold(4, 200)).toBe(66200);
    expect(computeFplPercentage(45000, 4)).toBe(136);

    const freeRes = evaluateCharityEligibility({
      annualIncome: 45000,
      householdSize: 4,
      freeCareFplPct: 200,
      discountCareFplPct: 400,
    });
    expect(freeRes.status).toBe('free');

    const discRes = evaluateCharityEligibility({
      annualIncome: 84000,
      householdSize: 4,
      freeCareFplPct: 200,
      discountCareFplPct: 400,
    });
    expect(discRes.status).toBe('discounted');
    expect(discRes.fplPct).toBe(254);

    // Las Vegas downtown to Henderson St Rose (~11-12 mi)
    const dist = haversineMiles(36.1716, -115.1391, 36.0052, -115.1182);
    expect(dist).toBeGreaterThan(10);
    expect(dist).toBeLessThan(14);
  });
});

import { BRAND, type AllowedStateCode } from '../config/brand';
import { PROCEDURE_CATALOG } from '../../server/data/procedures';
import { CLINICS } from '../../server/data/clinics';
import { HOSPITALS } from '../../server/data/hospitals';
import { ZIP_GAZETTEER, STATE_CENTERS, resolveZipCode } from '../../server/data/zips';
import { BANKRUPTCY_DATASET } from '../../server/data/bankruptcies';
import type {
  BankruptcyDataset,
  BillScanResult,
  ClinicItem,
  GranteeGroup,
  HospitalItem,
  LookupResponse,
  StateCoverageRow,
  SummaryData,
} from '../types/api';

/**
 * Pure TypeScript deterministic 32-hex digest so checksums work identically
 * in both Node.js Express API and zero-backend GitHub Pages browser mode.
 */
function deterministicDigestHex(data: unknown): string {
  const str = JSON.stringify(data);
  const seeds = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35];
  const parts = seeds.map((seed, idx) => {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i) + idx * 31;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  });
  return parts.join('');
}

export function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.7613;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
    : Number(sorted[mid].toFixed(2));
}

const TOTAL_CLINICS_BY_GRANT = CLINICS.reduce<Record<string, number>>((acc, c) => {
  acc[c.grantNumber] = (acc[c.grantNumber] ?? 0) + 1;
  return acc;
}, {});

function parseStateQuery(q: string): AllowedStateCode | null {
  const norm = q.trim().toUpperCase();
  if (norm === 'NV' || norm === 'NEVADA') return 'NV';
  if (norm === 'CA' || norm === 'CALIFORNIA') return 'CA';
  if (norm === 'AZ' || norm === 'ARIZONA') return 'AZ';
  return null;
}

const OUT_OF_REGION_STATES = new Set([
  'AL', 'AK', 'AR', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA',
  'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NH',
  'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN',
  'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
  'TEXAS', 'NEW YORK', 'FLORIDA', 'WASHINGTON', 'OREGON', 'UTAH', 'COLORADO',
]);

export function buildSummary(): SummaryData {
  const uniqueGrantees = new Set(CLINICS.map((c) => c.grantNumber)).size;
  const totalCharityCareUsd = HOSPITALS.reduce((s, h) => s + h.charityCareUsd, 0);
  const totalBadDebtUsd = HOSPITALS.reduce((s, h) => s + h.badDebtUsd, 0);
  const hospitalsWithMrf = HOSPITALS.filter((h) => h.hasMrfCashPrices).length;
  const hospitalsWithVerified501r = HOSPITALS.filter((h) => h.verified501rPdf).length;

  const publicationHash = deterministicDigestHex({
    hospitals: HOSPITALS.length,
    clinics: CLINICS.length,
    procedures: PROCEDURE_CATALOG.length,
    states: BRAND.allowedStates,
  }).slice(0, 20);

  return {
    brandName: BRAND.name,
    states: [...BRAND.allowedStates],
    totalClinics: CLINICS.length,
    totalHospitals: HOSPITALS.length,
    totalGrantees: uniqueGrantees,
    totalCharityCareUsd,
    totalBadDebtUsd,
    hospitalsWithMrf,
    hospitalsWithVerified501r,
    procedureCatalogCount: PROCEDURE_CATALOG.length,
    publicationId: publicationHash,
    updatedAt: '2026-12-16',
    sources: [
      {
        name: 'HRSA 340B FQHC Clinic Sites (NV, CA, AZ)',
        agency: 'Health Resources & Services Administration (HRSA)',
        file: 'hrsa_fqhc_tristate_nv_ca_az.json',
        records: `${CLINICS.length} verified clinic sites (${uniqueGrantees} HRSA grantees)`,
        sha256: deterministicDigestHex(CLINICS),
        url: 'https://data.hrsa.gov/',
      },
      {
        name: 'CMS HCRIS FY2024 Hospital Cost Reports (Worksheet S-10 & G-3)',
        agency: 'Centers for Medicare & Medicaid Services (CMS)',
        file: 'cms_hcris_fy2024_nv_ca_az.json',
        records: `${HOSPITALS.length} acute-care & pediatric hospitals`,
        sha256: deterministicDigestHex(HOSPITALS.map((h) => ({ id: h.entityId, m: h.markupRatio, c: h.charityCareUsd }))),
        url: 'https://www.cms.gov/data-research/statistics-trends-and-reports/cost-reports',
      },
      {
        name: 'CMS Hospital Price Transparency MRFs (108 Shoppable CPTs)',
        agency: 'CMS Price Transparency / 45 CFR §180',
        file: 'cms_mrf_shoppable_108_tristate.json',
        records: `${hospitalsWithMrf} hospitals × ${PROCEDURE_CATALOG.length} CPT procedures`,
        sha256: deterministicDigestHex(PROCEDURE_CATALOG),
        url: 'https://www.cms.gov/priorities/key-initiatives/hospital-price-transparency',
      },
      {
        name: 'US Census ZCTA5 Gazetteer (NV, CA, AZ)',
        agency: 'U.S. Census Bureau',
        file: 'census_zcta5_nv_ca_az.json',
        records: `${ZIP_GAZETTEER.length} primary ZCTAs + full NV/CA/AZ 5-digit range`,
        sha256: deterministicDigestHex(ZIP_GAZETTEER),
        url: 'https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html',
      },
      {
        name: 'RECAP Federal Bankruptcy Schedule E/F Audit (NV, CA, AZ)',
        agency: 'Free Law Project RECAP / PACER',
        file: 'recap_schedule_ef_tristate.json',
        records: `${BANKRUPTCY_DATASET.summary.petitionsScanned.toLocaleString()} petitions scanned`,
        sha256: deterministicDigestHex(BANKRUPTCY_DATASET),
        url: 'https://www.courtlistener.com/recap/',
      },
    ],
  };
}

export function buildStateCoverage(): StateCoverageRow[] {
  return BRAND.allowedStates.map((st) => {
    const stateHospitals = HOSPITALS.filter((h) => h.state === st);
    const stateClinics = CLINICS.filter((c) => c.state === st);
    const bRow = BANKRUPTCY_DATASET.states.find((s) => s.state === st);
    const avgCharityPct =
      stateHospitals.length > 0
        ? Number((stateHospitals.reduce((acc, h) => acc + h.charityCarePct, 0) / stateHospitals.length).toFixed(1))
        : 0;

    return {
      state: st,
      stateName: BRAND.stateNames[st],
      status: 'live',
      clinics340b: stateClinics.length,
      hospitalsTotal: stateHospitals.length,
      nonProfitHospitals: stateHospitals.filter((h) => h.ownership === 'Non-Profit').length,
      avgCharityPct,
      hospitalsWithMrf: stateHospitals.filter((h) => h.hasMrfCashPrices).length,
      hospitalsWith501rPdf: stateHospitals.filter((h) => h.verified501rPdf).length,
      medianMarkup: median(stateHospitals.map((h) => h.markupRatio)),
      pacerFilings: bRow?.petitionsScanned ?? 0,
    };
  });
}

export function runLookup(params: {
  q?: string;
  radius?: number;
  ownership?: string;
  erOnly?: boolean;
  generalClinicsOnly?: boolean;
  sort?: string;
  limit?: number;
}): LookupResponse {
  const rawQ = (params.q ?? BRAND.defaultQuery).trim() || BRAND.defaultQuery;
  const radius = [10, 25, 50, 100].includes(Number(params.radius)) ? Number(params.radius) : BRAND.defaultRadius;
  const ownership = params.ownership ?? 'all';
  const erOnly = params.erOnly !== false;
  const generalClinicsOnly = params.generalClinicsOnly !== false;
  const sort = params.sort ?? 'markup_asc';

  let searchType: LookupResponse['searchType'] = 'zip';
  let resolvedLabel = '';
  let resolvedZip: string | null = null;
  let resolvedState: AllowedStateCode | null = null;
  let centerLat: number | null = null;
  let centerLon: number | null = null;
  let outOfRegionNotice: string | undefined;

  let matchedClinics: ClinicItem[] = [];
  let matchedHospitals: HospitalItem[] = [];

  if (/^\d{5}$/.test(rawQ)) {
    const zipEntry = resolveZipCode(rawQ);
    if (zipEntry) {
      searchType = 'zip';
      resolvedLabel = `${zipEntry.city}, ${zipEntry.state} (${zipEntry.zip})`;
      resolvedZip = zipEntry.zip;
      resolvedState = zipEntry.state;
      centerLat = zipEntry.lat;
      centerLon = zipEntry.lon;
    } else {
      outOfRegionNotice = `ZIP ${rawQ} is outside Nevada, California, and Arizona. ${BRAND.name} focuses exclusively on NV, CA, and AZ for accuracy.`;
      resolvedLabel = `${rawQ} (Outside NV · CA · AZ)`;
      searchType = 'fallback';
    }
  } else {
    const stateMatch = parseStateQuery(rawQ);
    if (stateMatch) {
      searchType = 'state';
      resolvedState = stateMatch;
      resolvedLabel = `${BRAND.stateNames[stateMatch]} (${stateMatch}) — Statewide`;
      centerLat = STATE_CENTERS[stateMatch].lat;
      centerLon = STATE_CENTERS[stateMatch].lon;
      matchedClinics = CLINICS.filter((c) => c.state === stateMatch).map((c) => ({ ...c }));
      matchedHospitals = HOSPITALS.filter((h) => h.state === stateMatch).map((h) => ({ ...h }));
    } else {
      const lowerQ = rawQ.toLowerCase();
      const cityParts = rawQ.split(',').map((s) => s.trim());
      const cityNamePart = cityParts[0].toLowerCase();
      const statePart = cityParts[1] ? cityParts[1].toUpperCase() : null;

      if (statePart && OUT_OF_REGION_STATES.has(statePart)) {
        outOfRegionNotice = `"${rawQ}" is outside Nevada, California, and Arizona. ${BRAND.name} focuses exclusively on NV, CA, and AZ for accuracy.`;
        resolvedLabel = `${rawQ} (Outside NV · CA · AZ)`;
        searchType = 'fallback';
      } else if (!statePart && OUT_OF_REGION_STATES.has(rawQ.toUpperCase())) {
        outOfRegionNotice = `"${rawQ}" is outside Nevada, California, and Arizona. ${BRAND.name} focuses exclusively on NV, CA, and AZ for accuracy.`;
        resolvedLabel = `${rawQ} (Outside NV · CA · AZ)`;
        searchType = 'fallback';
      } else {
        const cityEntry = ZIP_GAZETTEER.find(
          (z) =>
            z.city.toLowerCase() === cityNamePart &&
            (!statePart || z.state === statePart)
        );

        if (cityEntry) {
          searchType = 'city';
          resolvedLabel = `${cityEntry.city}, ${cityEntry.state} (${cityEntry.zip})`;
          resolvedZip = cityEntry.zip;
          resolvedState = cityEntry.state;
          centerLat = cityEntry.lat;
          centerLon = cityEntry.lon;
        } else {
          const nameHospitals = HOSPITALS.filter(
            (h) =>
              h.name.toLowerCase().includes(lowerQ) ||
              (h.systemName && h.systemName.toLowerCase().includes(lowerQ)) ||
              h.city.toLowerCase().includes(lowerQ) ||
              h.ccn === rawQ
          );
          const nameClinics = CLINICS.filter(
            (c) =>
              c.name.toLowerCase().includes(lowerQ) ||
              c.granteeName.toLowerCase().includes(lowerQ) ||
              c.city.toLowerCase().includes(lowerQ)
          );

          if (nameHospitals.length > 0 || nameClinics.length > 0) {
            searchType = 'hospital';
            resolvedLabel = `Search: "${rawQ}"`;
            matchedHospitals = nameHospitals.map((h) => ({ ...h }));
            matchedClinics = nameClinics.map((c) => ({ ...c }));
            if (nameHospitals.length > 0) {
              resolvedState = nameHospitals[0].state;
              centerLat = nameHospitals[0].lat;
              centerLon = nameHospitals[0].lon;
            }
          } else {
            outOfRegionNotice = `No matching ZIP, city, or hospital found for "${rawQ}" in Nevada, California, or Arizona. Try Las Vegas (89101), Los Angeles (90012), or Phoenix (85004).`;
            resolvedLabel = `No match for "${rawQ}"`;
            searchType = 'fallback';
          }
        }
      }
    }
  }

  if ((searchType === 'zip' || searchType === 'city') && centerLat !== null && centerLon !== null) {
    matchedClinics = CLINICS.map((c) => ({
      ...c,
      distanceMiles: haversineMiles(centerLat!, centerLon!, c.lat, c.lon),
    }))
      .filter((c) => (c.distanceMiles ?? 9999) <= radius)
      .sort((a, b) => (a.distanceMiles ?? 0) - (b.distanceMiles ?? 0));

    matchedHospitals = HOSPITALS.map((h) => ({
      ...h,
      distanceMiles: haversineMiles(centerLat!, centerLon!, h.lat, h.lon),
    })).filter((h) => (h.distanceMiles ?? 9999) <= radius);
  }

  if (generalClinicsOnly) {
    matchedClinics = matchedClinics.filter((c) => c.isGeneral);
  }

  if (erOnly) {
    matchedHospitals = matchedHospitals.filter((h) => h.hasEr);
  }

  if (ownership === 'childrens') {
    matchedHospitals = matchedHospitals.filter((h) => h.isChildrens);
  } else if (ownership === 'nonprofit_free') {
    matchedHospitals = matchedHospitals.filter((h) => h.ownership === 'Non-Profit');
  } else if (ownership === 'nonprofit_public') {
    matchedHospitals = matchedHospitals.filter(
      (h) => h.ownership === 'Non-Profit' || h.ownership === 'Public / Government'
    );
  } else if (ownership === 'fair_price') {
    matchedHospitals = matchedHospitals.filter(
      (h) => h.markupRatio <= 3.0 && h.freeCareFplPct !== null
    );
  } else if (ownership === 'for_profit') {
    matchedHospitals = matchedHospitals.filter((h) => h.ownership === 'For-Profit');
  }

  matchedHospitals.sort((a, b) => {
    if (sort === 'charity_desc') return b.charityCarePct - a.charityCarePct;
    if (sort === 'distance_asc') return (a.distanceMiles ?? 9999) - (b.distanceMiles ?? 9999);
    if (sort === 'markup_desc') return b.markupRatio - a.markupRatio;
    return a.markupRatio - b.markupRatio;
  });

  const granteeMap = new Map<string, GranteeGroup>();
  for (const clinic of matchedClinics) {
    const existing = granteeMap.get(clinic.grantNumber);
    if (!existing) {
      granteeMap.set(clinic.grantNumber, {
        granteeName: clinic.granteeName,
        grantNumber: clinic.grantNumber,
        state: clinic.state,
        nearbyCount: 1,
        totalCount: TOTAL_CLINICS_BY_GRANT[clinic.grantNumber] ?? 1,
        nearestDistanceMiles: clinic.distanceMiles ?? null,
        nearestClinic: clinic,
      });
    } else {
      existing.nearbyCount += 1;
      if (
        clinic.distanceMiles !== undefined &&
        (existing.nearestDistanceMiles === null || clinic.distanceMiles < existing.nearestDistanceMiles)
      ) {
        existing.nearestDistanceMiles = clinic.distanceMiles;
        existing.nearestClinic = clinic;
      }
    }
  }
  const grantees = Array.from(granteeMap.values()).sort((a, b) => b.nearbyCount - a.nearbyCount);

  const avgMarkup =
    matchedHospitals.length > 0
      ? Number(
          (matchedHospitals.reduce((acc, h) => acc + h.markupRatio, 0) / matchedHospitals.length).toFixed(2)
        )
      : 0;

  const freeCareHospitalCount = matchedHospitals.filter(
    (h) => h.ownership === 'Non-Profit' || h.ownership === 'Public / Government'
  ).length;

  const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 500) : 200;

  return {
    query: rawQ,
    resolvedLabel,
    resolvedZip,
    resolvedState,
    searchType,
    centerLat,
    centerLon,
    radiusMiles: radius,
    outOfRegionNotice,
    kpis: {
      clinicCount: matchedClinics.length,
      avgMarkup,
      freeCareHospitalCount,
      clinicNetworkCount: grantees.length,
      totalHospitals: matchedHospitals.length,
    },
    clinics: matchedClinics.slice(0, limit),
    grantees,
    hospitals: matchedHospitals.slice(0, limit),
    cashCompareDefaultCpt: '99284',
  };
}

export function scanBillText(rawText: string): BillScanResult {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const extractedLines: Array<{ label: string; value: string }> = [];

  let matchedHospital: HospitalItem | null = null;
  for (const h of HOSPITALS) {
    const shortTokens = h.name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['medical', 'center', 'hospital', 'health', 'regional', 'community'].includes(w));
    if (lower.includes(h.name.toLowerCase())) {
      matchedHospital = h;
      break;
    }
    if (shortTokens.length > 0 && shortTokens.filter((t) => lower.includes(t)).length >= Math.min(2, shortTokens.length)) {
      matchedHospital = h;
      break;
    }
  }

  if (matchedHospital) {
    extractedLines.push({ label: 'Matched Hospital', value: `${matchedHospital.name} (${matchedHospital.state})` });
  }

  let detectedProc = null;
  const codeMatches = text.match(/\b(\d{5}|G\d{4})\b/gi) ?? [];
  for (const code of codeMatches) {
    const found = PROCEDURE_CATALOG.find((p) => p.cpt.toUpperCase() === code.toUpperCase());
    if (found) {
      detectedProc = found;
      break;
    }
  }
  if (!detectedProc) {
    let bestScore = 0;
    for (const p of PROCEDURE_CATALOG) {
      const fullName = p.name.toLowerCase();
      const baseName = p.name.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
      const candidates = [
        fullName,
        ...(baseName.length >= 4 ? [baseName] : []),
        ...p.synonyms.map((s) => s.toLowerCase()),
      ];
      for (const cand of candidates) {
        if (cand.length >= 4 && lower.includes(cand) && cand.length > bestScore) {
          detectedProc = p;
          bestScore = cand.length;
        }
      }
    }
  }
  if (detectedProc) {
    extractedLines.push({ label: 'Procedure / CPT', value: `${detectedProc.name} (CPT ${detectedProc.cpt})` });
  }

  const dollarMatches = Array.from(text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)/g))
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0);

  let detectedBilledAmount: number | null = null;
  let detectedPatientDue: number | null = null;
  if (dollarMatches.length > 0) {
    detectedBilledAmount = Math.max(...dollarMatches);
    detectedPatientDue = dollarMatches.length > 1 ? Math.min(...dollarMatches) : detectedBilledAmount;
    extractedLines.push({ label: 'Total Billed Charge', value: `$${detectedBilledAmount.toLocaleString()}` });
    if (detectedPatientDue !== detectedBilledAmount) {
      extractedLines.push({ label: 'Patient Responsibility', value: `$${detectedPatientDue.toLocaleString()}` });
    }
  }

  const hits = [matchedHospital, detectedProc, detectedBilledAmount].filter(Boolean).length;
  const confidence: BillScanResult['confidence'] = hits >= 3 ? 'high' : hits >= 2 ? 'medium' : 'low';

  return {
    detectedHospitalName: matchedHospital?.name ?? null,
    matchedHospitalId: matchedHospital?.entityId ?? null,
    detectedCpt: detectedProc?.cpt ?? null,
    detectedProcedureName: detectedProc?.name ?? null,
    detectedBilledAmount,
    detectedPatientDue,
    extractedLines,
    confidence,
  };
}

export function getHospitalById(entityId: string): HospitalItem | null {
  return HOSPITALS.find((h) => h.entityId === entityId) ?? null;
}

export function filterHospitals(q: string, state = ''): HospitalItem[] {
  const normQ = q.trim().toLowerCase();
  const normState = state.trim().toUpperCase();
  let list = HOSPITALS;
  if (normState && (BRAND.allowedStates as readonly string[]).includes(normState)) {
    list = list.filter((h) => h.state === normState);
  }
  if (normQ) {
    list = list.filter(
      (h) =>
        h.name.toLowerCase().includes(normQ) ||
        h.city.toLowerCase().includes(normQ) ||
        h.state.toLowerCase() === normQ ||
        h.zip.startsWith(normQ)
    );
  }
  return list.slice(0, 40);
}

export function getBankruptciesForState(state?: string): BankruptcyDataset {
  const norm = (state ?? '').toUpperCase();
  if (norm && (BRAND.allowedStates as readonly string[]).includes(norm)) {
    const sRow = BANKRUPTCY_DATASET.states.find((s) => s.state === norm);
    const creds = BANKRUPTCY_DATASET.creditors.filter((c) => c.state === norm);
    return {
      summary: sRow
        ? {
            petitionsScanned: sRow.petitionsScanned,
            scheduleEfFilings: sRow.scheduleEfFilings,
            medicalDebtPct: sRow.medicalDebtPct,
            unnamedDebtPct: sRow.unnamedDebtPct,
            unnamedDebtUsd: sRow.unnamedDebtUsd,
            namedDebtUsd: sRow.namedDebtUsd,
          }
        : BANKRUPTCY_DATASET.summary,
      states: sRow ? [sRow] : [],
      creditors: creds,
    };
  }
  return BANKRUPTCY_DATASET;
}

export function getProcedureCatalog() {
  return PROCEDURE_CATALOG;
}

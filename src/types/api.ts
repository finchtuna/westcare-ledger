import type { AllowedStateCode } from '../config/brand';

export type OwnershipType = 'Non-Profit' | 'Public / Government' | 'For-Profit';

export interface DataSourceChecksum {
  name: string;
  agency: string;
  file: string;
  records: string;
  sha256: string;
  url: string;
}

export interface SummaryData {
  brandName: string;
  states: AllowedStateCode[];
  totalClinics: number;
  totalHospitals: number;
  totalGrantees: number;
  totalCharityCareUsd: number;
  totalBadDebtUsd: number;
  hospitalsWithMrf: number;
  hospitalsWithVerified501r: number;
  procedureCatalogCount: number;
  publicationId: string;
  updatedAt: string;
  sources: DataSourceChecksum[];
}

export interface ProcedureCatalogItem {
  cpt: string;
  name: string;
  category: string;
  synonyms: string[];
  quickPill?: boolean;
  typicalMedicareRate: number;
}

export interface ClinicItem {
  id: string;
  name: string;
  granteeName: string;
  grantNumber: string;
  address: string;
  city: string;
  state: AllowedStateCode;
  zip: string;
  phone: string;
  website: string;
  lat: number;
  lon: number;
  distanceMiles?: number;
  is340b: boolean;
  isPatientRun: boolean;
  isGeneral: boolean;
  hours: string;
  siteType: string;
}

export interface GranteeGroup {
  granteeName: string;
  grantNumber: string;
  state: AllowedStateCode;
  nearbyCount: number;
  totalCount: number;
  nearestDistanceMiles: number | null;
  nearestClinic: ClinicItem;
}

export interface HospitalProcedurePrice {
  cpt: string;
  name: string;
  category: string;
  cashPrice: number;
  grossCharge: number;
  insurerMin: number;
  insurerMax: number;
  medicareRate: number;
}

export interface PolicyCitation {
  page: number;
  label: string;
  quote: string;
}

export interface HospitalItem {
  entityId: string;
  ccn: string;
  name: string;
  systemName?: string;
  address: string;
  city: string;
  state: AllowedStateCode;
  zip: string;
  phone: string;
  lat: number;
  lon: number;
  distanceMiles?: number;
  ownership: OwnershipType;
  isChildrens: boolean;
  hasEr: boolean;
  cmsRating: number | null;
  markupRatio: number;
  billedChargesUsd: number;
  operatingCostUsd: number;
  operatingMarginPct: number;
  charityCarePct: number;
  charityCareUsd: number;
  badDebtUsd: number;
  aidPerBadDebtDollar: number;
  freeCareFplPct: number | null;
  discountCareFplPct: number | null;
  policyUrl?: string;
  verified501rPdf: boolean;
  policyPdfSha256?: string;
  policyCitations?: PolicyCitation[];
  employer120MedicareFit: 'Strong Fit' | 'Moderate Fit' | 'High Markup';
  hasMrfCashPrices: boolean;
  procedureCount: number;
  erCashPrice: number | null;
  prices: Record<string, HospitalProcedurePrice>;
}

export interface LookupResponse {
  query: string;
  resolvedLabel: string;
  resolvedZip: string | null;
  resolvedState: AllowedStateCode | null;
  searchType: 'zip' | 'city' | 'state' | 'hospital' | 'fallback';
  centerLat: number | null;
  centerLon: number | null;
  radiusMiles: number;
  outOfRegionNotice?: string;
  kpis: {
    clinicCount: number;
    avgMarkup: number;
    freeCareHospitalCount: number;
    clinicNetworkCount: number;
    totalHospitals: number;
  };
  clinics: ClinicItem[];
  grantees: GranteeGroup[];
  hospitals: HospitalItem[];
  cashCompareDefaultCpt: string;
}

export interface StateCoverageRow {
  state: AllowedStateCode;
  stateName: string;
  status: 'live' | 'expanding';
  clinics340b: number;
  hospitalsTotal: number;
  nonProfitHospitals: number;
  avgCharityPct: number;
  hospitalsWithMrf: number;
  hospitalsWith501rPdf: number;
  medianMarkup: number;
  pacerFilings: number;
}

export interface BankruptcyStateRow {
  state: AllowedStateCode;
  stateName: string;
  petitionsScanned: number;
  scheduleEfFilings: number;
  withMedicalDebtCount: number;
  medicalDebtPct: number;
  unnamedDebtUsd: number;
  namedDebtUsd: number;
  unnamedDebtPct: number;
  medianMedicalClaimUsd: number;
}

export interface BankruptcyCreditorRow {
  id: string;
  state: AllowedStateCode;
  creditorName: string;
  category: 'Debt Collector' | 'Hospital System' | 'ER Staffing / Billing' | 'Ambulance / Air Med' | 'Lab & Imaging';
  filingsCount: number;
  totalUsd: number;
  isUnnamedCollector: boolean;
}

export interface BankruptcyDataset {
  summary: {
    petitionsScanned: number;
    scheduleEfFilings: number;
    medicalDebtPct: number;
    unnamedDebtPct: number;
    unnamedDebtUsd: number;
    namedDebtUsd: number;
  };
  states: BankruptcyStateRow[];
  creditors: BankruptcyCreditorRow[];
}

export interface BillScanResult {
  detectedHospitalName: string | null;
  matchedHospitalId: string | null;
  detectedCpt: string | null;
  detectedProcedureName: string | null;
  detectedBilledAmount: number | null;
  detectedPatientDue: number | null;
  extractedLines: Array<{ label: string; value: string }>;
  confidence: 'high' | 'medium' | 'low';
}

import type {
  BankruptcyDataset,
  BillScanResult,
  HospitalItem,
  LookupResponse,
  ProcedureCatalogItem,
  StateCoverageRow,
  SummaryData,
} from '../types/api';
import {
  buildStateCoverage,
  buildSummary,
  filterHospitals,
  getBankruptciesForState,
  getHospitalById,
  getProcedureCatalog,
  runLookup,
  scanBillText,
} from './engine';

const IS_STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === 'true';

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function fetchSummary(): Promise<SummaryData> {
  if (IS_STATIC_DEMO) return buildSummary();
  return getJson<SummaryData>('/api/v1/summary');
}

export async function fetchProcedureCatalog(): Promise<ProcedureCatalogItem[]> {
  if (IS_STATIC_DEMO) return getProcedureCatalog();
  const data = await getJson<{ count: number; procedures: ProcedureCatalogItem[] }>('/api/v1/procedures/catalog');
  return data.procedures;
}

export async function fetchLookup(params: {
  q: string;
  radius: number;
  ownership: string;
  erOnly: boolean;
  generalClinicsOnly: boolean;
  sort: string;
}): Promise<LookupResponse> {
  if (IS_STATIC_DEMO) {
    return runLookup({
      q: params.q,
      radius: params.radius,
      ownership: params.ownership,
      erOnly: params.erOnly,
      generalClinicsOnly: params.generalClinicsOnly,
      sort: params.sort,
    });
  }
  const sp = new URLSearchParams({
    q: params.q,
    radius: String(params.radius),
    ownership: params.ownership,
    er_only: String(params.erOnly),
    general_clinics_only: String(params.generalClinicsOnly),
    sort: params.sort,
  });
  return getJson<LookupResponse>(`/api/v1/lookup?${sp.toString()}`);
}

export async function fetchHospitalDetail(entityId: string): Promise<HospitalItem> {
  if (IS_STATIC_DEMO) {
    const h = getHospitalById(entityId);
    if (!h) throw new Error('Hospital not found in Nevada, California, or Arizona dataset.');
    return h;
  }
  return getJson<HospitalItem>(`/api/v1/hospitals/${encodeURIComponent(entityId)}`);
}

export async function searchHospitals(q: string): Promise<HospitalItem[]> {
  if (IS_STATIC_DEMO) return filterHospitals(q);
  const sp = new URLSearchParams();
  if (q.trim()) sp.set('q', q.trim());
  const data = await getJson<{ count: number; hospitals: HospitalItem[] }>(`/api/v1/hospitals?${sp.toString()}`);
  return data.hospitals;
}

export async function fetchStatesCoverage(): Promise<StateCoverageRow[]> {
  if (IS_STATIC_DEMO) return buildStateCoverage();
  const data = await getJson<{ states: StateCoverageRow[] }>('/api/v1/states');
  return data.states;
}

export async function fetchBankruptcies(state?: string): Promise<BankruptcyDataset> {
  if (IS_STATIC_DEMO) return getBankruptciesForState(state && state !== 'ALL' ? state : undefined);
  const qs = state && state !== 'ALL' ? `?state=${encodeURIComponent(state)}` : '';
  return getJson<BankruptcyDataset>(`/api/v1/bankruptcies${qs}`);
}

export async function scanBill(text: string): Promise<BillScanResult> {
  if (IS_STATIC_DEMO) {
    if (!text.trim()) throw new Error('Please paste bill text or upload a bill file to scan.');
    return scanBillText(text);
  }
  const res = await fetch('/api/v1/bill-scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || 'Failed to scan bill text');
  }
  return res.json() as Promise<BillScanResult>;
}

export async function submitPilotRequest(payload: {
  name: string;
  company: string;
  email: string;
  track: string;
  notes: string;
}): Promise<{ ok: boolean; referenceId: string }> {
  if (IS_STATIC_DEMO) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())) {
      throw new Error('A valid work email address is required.');
    }
    const code = Math.floor(0x100000 + Math.random() * 0xefffff)
      .toString(16)
      .toUpperCase();
    return { ok: true, referenceId: `WC-${code}` };
  }
  const res = await fetch('/api/v1/pilot-request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || 'Could not submit inquiry');
  }
  return res.json() as Promise<{ ok: boolean; referenceId: string }>;
}

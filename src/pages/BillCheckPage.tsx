import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Upload,
  FileText,
  Sparkles,
  Copy,
  Check,
  Printer,
  Search,
  Building2,
} from 'lucide-react';
import { BRAND } from '../config/brand';
import type { BillScanResult, HospitalItem, ProcedureCatalogItem } from '../types/api';
import { fetchHospitalDetail, fetchProcedureCatalog, scanBill, searchHospitals } from '../lib/api';
import { evaluateCharityEligibility } from '../lib/fpl';
import { formatCurrency } from '../lib/format';

const EXAMPLE_HOSPITALS = [
  { id: 'hosp-290007', label: 'UMC Southern Nevada (NV)' },
  { id: 'hosp-291313', label: 'Banner Churchill (NV)' },
  { id: 'hosp-050454', label: 'UCSF Medical Center (CA)' },
  { id: 'hosp-030002', label: 'Banner UMC Phoenix (AZ)' },
];

const SAMPLE_BILL_TEXT = `PATIENT BILLING STATEMENT
Banner Churchill Community Hospital — Fallon, NV
Date of Service: 11/14/2026
Procedure: CPT 70551 Brain MRI (No Contrast)
Total Hospital Charges: $4,250.00
Patient Balance Due: $2,400.00`;

export function generateLeverageLetter(params: {
  hospital: HospitalItem;
  procedureName: string;
  cpt: string;
  billedAmount: number;
  householdSize: number;
  annualIncome: number;
  fplPct: number;
  eligibilityHeadline: string;
  cashPrice: number | null;
  insurerMin: number | null;
  insurerMax: number | null;
}): string {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const caNote =
    params.hospital.state === 'CA'
      ? '\n- Compliance with California Hospital Fair Pricing Policies (Health & Safety Code §127400 et seq. / AB 1020), which mandate 100% charity care for qualifying households up to 400% FPL and prohibit negative credit reporting prior to 180 days.'
      : '';

  const priceBlock =
    params.cashPrice !== null
      ? `2. CMS PRICE TRANSPARENCY BENCHMARK (45 CFR §180)\nMy billed charge of ${formatCurrency(params.billedAmount)} for ${params.procedureName} (CPT ${params.cpt}) is ${Number((params.billedAmount / params.cashPrice).toFixed(1))}x your published self-pay discounted cash price of ${formatCurrency(params.cashPrice)}${
          params.insurerMin !== null && params.insurerMax !== null
            ? ` (published insurer negotiated range: ${formatCurrency(params.insurerMin)}–${formatCurrency(params.insurerMax)})`
            : ''
        }. Please adjust the self-pay balance to no more than your published cash rate or Amounts Generally Billed (AGB).`
      : `2. ITEMIZED CPT AUDIT & PROMPT-PAY CASH BENCHMARK\nPlease provide a fully itemized statement with 5-digit CPT/HCPCS codes and revenue codes for the ${formatCurrency(params.billedAmount)} billed charge (${params.procedureName}, CPT ${params.cpt}), and quote your lowest self-pay cash / Amounts Generally Billed (AGB) rate.`;

  return `${today}

Patient Financial Services / Billing Department
${params.hospital.name}
${params.hospital.address}
Phone: ${params.hospital.phone}

RE: Formal Request for Itemized Bill, IRS §501(r) Financial Assistance Screening & Cash-Rate Adjustment
Service / Procedure: ${params.procedureName} (CPT ${params.cpt})
Billed Amount: ${formatCurrency(params.billedAmount)}

To Whom It May Concern:

I am writing regarding the balance billed for services received at ${params.hospital.name}. Before making payment, I am formally requesting:

1. IRS SECTION 501(r) FINANCIAL ASSISTANCE & COLLECTION PAUSE
Based on 2026 HHS Federal Poverty Guidelines for a household of ${params.householdSize} with annual gross income of ${formatCurrency(params.annualIncome)} (${params.fplPct}% FPL), my status indicates: ${params.eligibilityHeadline}.
- Please mail or upload your Financial Assistance Policy (FAP) application and Plain Language Summary.
- Please confirm in writing that all Extraordinary Collection Actions (ECAs), including credit reporting and third-party collections, are paused during the 240-day federal application window.${caNote}

${priceBlock}

3. WRITTEN CONFIRMATION
Please pause billing escalation and respond in writing with (a) the itemized CPT statement, (b) the financial assistance application, and (c) the adjusted self-pay / AGB balance.

Sincerely,

[Your Full Name]
[Your Phone / Email]
[Account / Patient Reference Number]`;
}

export function BillCheckPage() {
  const [searchParams] = useSearchParams();
  const initialHospitalId = searchParams.get('hospital') || 'hosp-291313';
  const initialCpt = searchParams.get('cpt') || '99284';

  const [catalog, setCatalog] = useState<ProcedureCatalogItem[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<HospitalItem | null>(null);
  const [hospitalQuery, setHospitalQuery] = useState('');
  const [hospitalResults, setHospitalResults] = useState<HospitalItem[]>([]);

  // Bill scanner
  const [pasteOpen, setPasteOpen] = useState(false);
  const [billText, setBillText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<BillScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 1: FPL
  const [householdSize, setHouseholdSize] = useState(4);
  const [annualIncome, setAnnualIncome] = useState(84000);

  // Step 2: Benchmark
  const [selectedCpt, setSelectedCpt] = useState(initialCpt);
  const [billedAmount, setBilledAmount] = useState(4000);

  // Step 3: Letter copy state
  const [letterCopied, setLetterCopied] = useState(false);

  useEffect(() => {
    document.title = `Bill Check & §501(r) Calculator | ${BRAND.name}`;
    fetchProcedureCatalog().then(setCatalog).catch(() => {});
  }, []);

  useEffect(() => {
    fetchHospitalDetail(initialHospitalId)
      .then(setSelectedHospital)
      .catch(() => {});
  }, [initialHospitalId]);

  useEffect(() => {
    if (!hospitalQuery.trim()) {
      setHospitalResults([]);
      return;
    }
    const timer = setTimeout(() => {
      searchHospitals(hospitalQuery).then(setHospitalResults).catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [hospitalQuery]);

  async function selectHospitalById(id: string) {
    try {
      const h = await fetchHospitalDetail(id);
      setSelectedHospital(h);
      setHospitalQuery('');
      setHospitalResults([]);
    } catch {
      // ignore
    }
  }

  async function runBillScan(textToScan: string) {
    setScanning(true);
    setScanError(null);
    try {
      const res = await scanBill(textToScan);
      setScanResult(res);
      if (res.matchedHospitalId) {
        await selectHospitalById(res.matchedHospitalId);
      }
      if (res.detectedCpt) {
        setSelectedCpt(res.detectedCpt);
      }
      if (res.detectedBilledAmount) {
        setBilledAmount(res.detectedBilledAmount);
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setScanning(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    try {
      const text = await file.text();
      if (text && /[A-Za-z0-9]{4,}/.test(text.slice(0, 2000))) {
        setBillText(text.slice(0, 8000));
        setPasteOpen(true);
        await runBillScan(text.slice(0, 8000));
      } else {
        setScanError('Binary image/PDF uploaded — paste key text lines below (hospital name, CPT code, total charge) for instant zero-storage extraction.');
        setPasteOpen(true);
      }
    } catch {
      setScanError('Could not read file text. Please use Paste Bill Text below.');
      setPasteOpen(true);
    }
  }

  const eligibility = useMemo(() => {
    return evaluateCharityEligibility({
      annualIncome,
      householdSize,
      freeCareFplPct: selectedHospital?.freeCareFplPct ?? 200,
      discountCareFplPct: selectedHospital?.discountCareFplPct ?? 400,
    });
  }, [annualIncome, householdSize, selectedHospital]);

  const selectedProc = useMemo(
    () => catalog.find((p) => p.cpt === selectedCpt) ?? catalog[0],
    [catalog, selectedCpt]
  );

  const hospitalPrice = selectedHospital?.prices?.[selectedCpt] ?? null;
  const overchargeMultiple =
    hospitalPrice && hospitalPrice.cashPrice > 0
      ? Number((billedAmount / hospitalPrice.cashPrice).toFixed(1))
      : null;

  const letterText = useMemo(() => {
    if (!selectedHospital) return '';
    return generateLeverageLetter({
      hospital: selectedHospital,
      procedureName: selectedProc?.name ?? 'Hospital Procedure',
      cpt: selectedCpt,
      billedAmount,
      householdSize,
      annualIncome,
      fplPct: eligibility.fplPct,
      eligibilityHeadline: eligibility.headline,
      cashPrice: hospitalPrice?.cashPrice ?? null,
      insurerMin: hospitalPrice?.insurerMin ?? null,
      insurerMax: hospitalPrice?.insurerMax ?? null,
    });
  }, [selectedHospital, selectedProc, selectedCpt, billedAmount, householdSize, annualIncome, eligibility, hospitalPrice]);

  async function handleCopyLetter() {
    try {
      await navigator.clipboard.writeText(letterText);
    } catch {
      // ignore
    }
    setLetterCopied(true);
    setTimeout(() => setLetterCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="no-print ledger-card p-5 sm:p-6">
        <span className="badge-teal rounded-full px-2.5 py-0.5 text-xs font-semibold">
          Free Patient Advocacy Tool · {BRAND.regionLabel}
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Hospital Bill Check &amp; §501(r) Free-Care Calculator
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm" style={{ color: 'var(--ink-muted)' }}>
          Check if you qualify for 100% free charity care, benchmark your bill against published CMS hospital cash prices in NV, CA, or AZ, and generate a ready-to-send dispute letter in 60 seconds.
        </p>

        {/* Zero-Storage Bill Scanner */}
        <div className="ledger-card-elevated mt-5 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold">
                <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                Zero-Storage Bill Photo / PDF / Text Scanner
              </div>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
                Extracts hospital name, CPT code, and billed charges without storing your medical bill or personal data.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,.pdf,.png,.jpg,.jpeg"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
              >
                <Upload className="h-3.5 w-3.5" /> Upload Photo / PDF
              </button>
              <button
                type="button"
                onClick={() => setPasteOpen((v) => !v)}
                className="btn-outline-teal inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
              >
                <FileText className="h-3.5 w-3.5" /> Paste Bill Text
              </button>
            </div>
          </div>

          {pasteOpen && (
            <div className="mt-3 space-y-2.5">
              <textarea
                rows={4}
                value={billText}
                onChange={(e) => setBillText(e.target.value)}
                placeholder="Paste text from your MyChart / hospital portal bill (e.g. hospital name, CPT code 70551, billed amount $4,250)..."
                className="input-ledger w-full p-3 font-mono-code text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={scanning || !billText.trim()}
                  onClick={() => runBillScan(billText)}
                  className="btn-primary px-4 py-1.5 text-xs disabled:opacity-50"
                >
                  {scanning ? 'Extracting...' : 'Extract Bill Details'}
                </button>
                <button
                  type="button"
                  onClick={() => setBillText(SAMPLE_BILL_TEXT)}
                  className="btn-outline px-3 py-1.5 text-xs"
                >
                  Load Sample NV Bill
                </button>
              </div>
            </div>
          )}

          {scanError && (
            <div className="mt-2.5 text-xs font-medium" style={{ color: 'var(--warn)' }}>
              {scanError}
            </div>
          )}

          {scanResult && scanResult.extractedLines.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {scanResult.extractedLines.map((line) => (
                <span key={line.label} className="badge-patient-first rounded-md px-2.5 py-1 text-xs">
                  <strong>{line.label}:</strong> {line.value}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Hospital Selector */}
      <section className="no-print ledger-card p-5">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Building2 className="h-4 w-4" style={{ color: 'var(--accent)' }} />
          Select Your Hospital (NV · CA · AZ)
        </div>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--ink-muted)' }}
          />
          <input
            type="text"
            value={hospitalQuery}
            onChange={(e) => setHospitalQuery(e.target.value)}
            placeholder="Search any hospital in Nevada, California, or Arizona..."
            className="input-ledger w-full py-2 pr-3 pl-9 text-sm"
          />
          {hospitalResults.length > 0 && (
            <div
              className="absolute right-0 left-0 z-20 mt-1 max-h-60 overflow-y-auto rounded-lg border shadow-xl"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--hairline)' }}
            >
              {hospitalResults.map((h) => (
                <button
                  key={h.entityId}
                  type="button"
                  onClick={() => selectHospitalById(h.entityId)}
                  className="flex w-full items-center justify-between border-b px-3.5 py-2.5 text-left text-xs hover:bg-white/[0.04]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <div>
                    <div className="font-semibold">{h.name}</div>
                    <div style={{ color: 'var(--ink-muted)' }}>
                      {h.city}, {h.state} · {h.ownership}
                    </div>
                  </div>
                  <span className="font-mono-code font-semibold" style={{ color: 'var(--accent)' }}>
                    {h.markupRatio.toFixed(2)}x
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span style={{ color: 'var(--ink-muted)' }}>Examples:</span>
          {EXAMPLE_HOSPITALS.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => selectHospitalById(ex.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                selectedHospital?.entityId === ex.id ? 'badge-teal font-semibold' : 'badge-neutral'
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {selectedHospital && (
          <div className="broadsheet-rule mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 text-xs">
            <div>
              <span className="font-bold">{selectedHospital.name}</span>{' '}
              <span style={{ color: 'var(--ink-muted)' }}>
                · {selectedHospital.city}, {selectedHospital.state} · {selectedHospital.ownership} ·{' '}
                {selectedHospital.freeCareFplPct ? `Free ≤${selectedHospital.freeCareFplPct}% FPL` : 'Policy pending'}
              </span>
            </div>
            <Link
              to={`/hospitals/${encodeURIComponent(selectedHospital.entityId)}`}
              className="font-semibold hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              View Full Hospital Ledger →
            </Link>
          </div>
        )}
      </section>

      {/* Step 1 + Step 2 Grid */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Step 1 — IRS §501(r) Charity-Care Calculator */}
        <section className="ledger-card p-5">
          <div className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Step 1
          </div>
          <h2 className="mt-1 text-lg font-bold">IRS §501(r) Charity-Care Calculator</h2>

          <div className="mt-4">
            <label className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Household Size
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setHouseholdSize(sz)}
                  className={`rounded-lg px-3 py-1.5 font-mono-code text-xs font-semibold ${
                    householdSize === sz ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="bill-check-income" style={{ color: 'var(--ink-muted)' }}>
                Annual Gross Household Income
              </label>
              <span className="font-mono-code font-bold tabular-nums">{formatCurrency(annualIncome)}/yr</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={220000}
                step={1000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="flex-1 accent-teal-500"
              />
              <input
                id="bill-check-income"
                type="number"
                min={0}
                max={500000}
                step={1000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Math.max(0, Number(e.target.value) || 0))}
                className="input-ledger w-28 px-2.5 py-1.5 font-mono-code text-xs tabular-nums"
              />
            </div>
          </div>

          <div
            className="mt-5 rounded-xl p-4"
            style={{
              backgroundColor:
                eligibility.status === 'free'
                  ? 'var(--ok-soft)'
                  : eligibility.status === 'discounted'
                    ? 'var(--accent-soft)'
                    : 'var(--warn-soft)',
              border: `1px solid ${
                eligibility.status === 'free'
                  ? 'var(--ok-border)'
                  : eligibility.status === 'discounted'
                    ? 'var(--accent-border)'
                    : 'var(--warn-border)'
              }`,
            }}
          >
            <div className="font-mono-code text-xs font-bold uppercase tabular-nums">
              {eligibility.fplPct}% of 2026 HHS Federal Poverty Level
            </div>
            <div className="mt-1 text-base font-bold">{eligibility.headline}</div>
            {eligibility.freeIncomeCap && (
              <div className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
                This hospital&apos;s 100% free-care cap for a family of {householdSize}:{' '}
                <strong style={{ color: 'var(--ink)' }}>{formatCurrency(eligibility.freeIncomeCap)}/yr</strong>
              </div>
            )}
          </div>
        </section>

        {/* Step 2 — CMS Cash & Insurer Rate Benchmark */}
        <section className="ledger-card p-5">
          <div className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Step 2
          </div>
          <h2 className="mt-1 text-lg font-bold">CMS Cash &amp; Insurer Rate Benchmark</h2>

          <div className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="bill-check-procedure" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Procedure / CPT Code (108 Shoppable Services)
              </label>
              <select
                id="bill-check-procedure"
                value={selectedCpt}
                onChange={(e) => setSelectedCpt(e.target.value)}
                className="input-ledger w-full px-3 py-2 text-xs sm:text-sm"
              >
                {catalog.map((p) => (
                  <option key={p.cpt} value={p.cpt}>
                    {p.name} ({p.cpt}) — {p.category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="bill-check-billed" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Your Billed Charge ($)
              </label>
              <input
                id="bill-check-billed"
                type="number"
                min={0}
                step={50}
                value={billedAmount}
                onChange={(e) => setBilledAmount(Math.max(0, Number(e.target.value) || 0))}
                className="input-ledger w-full px-3 py-2 font-mono-code text-sm tabular-nums"
              />
            </div>
          </div>

          {hospitalPrice ? (
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="ledger-card-elevated p-3">
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  Published Cash
                </div>
                <div className="mt-1 font-mono-code text-lg font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                  {formatCurrency(hospitalPrice.cashPrice)}
                </div>
              </div>
              <div className="ledger-card-elevated p-3">
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  Insurer Range
                </div>
                <div className="mt-1 font-mono-code text-sm font-bold tabular-nums">
                  {formatCurrency(hospitalPrice.insurerMin)}–{formatCurrency(hospitalPrice.insurerMax)}
                </div>
              </div>
              <div className="ledger-card-elevated p-3">
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  Your Multiple
                </div>
                <div
                  className="mt-1 font-mono-code text-lg font-bold tabular-nums"
                  style={{
                    color: (overchargeMultiple ?? 1) > 1.2 ? 'var(--danger)' : 'var(--ok)',
                  }}
                >
                  {overchargeMultiple ? `${overchargeMultiple}x` : '—'}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  vs. cash rate
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              No published MRF cash rate on file for CPT {selectedCpt} at this facility.
            </div>
          )}
        </section>
      </div>

      {/* Step 3 — Ready-to-Send Leverage Letter */}
      {selectedHospital && (
        <section className="action-sheet-paper ledger-card p-5 sm:p-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                Step 3
              </div>
              <h2 className="mt-1 text-lg font-bold">Ready-to-Send Leverage &amp; Dispute Letter</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyLetter}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                {letterCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {letterCopied ? 'Letter Copied ✓' : 'Copy Letter'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </button>
            </div>
          </div>

          <pre
            className="mt-4 overflow-x-auto rounded-xl p-4 font-mono-code text-xs leading-relaxed whitespace-pre-wrap"
            style={{ backgroundColor: 'var(--elevated)', border: '1px solid var(--hairline)' }}
          >
            {letterText}
          </pre>
        </section>
      )}
    </div>
  );
}

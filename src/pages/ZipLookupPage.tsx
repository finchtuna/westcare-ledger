import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Share2,
  Check,
  ArrowDown,
  ArrowRight,
  ExternalLink,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import { BRAND } from '../config/brand';
import type { LookupResponse, ProcedureCatalogItem, StateCoverageRow, SummaryData } from '../types/api';
import { fetchLookup, fetchProcedureCatalog, fetchStatesCoverage, fetchSummary } from '../lib/api';
import { evaluateCharityEligibility, getFplThreshold } from '../lib/fpl';
import { formatCashShort, formatCompactUsd, formatCurrency, markupTier, renderStars } from '../lib/format';
import { QuickStartGuide } from '../components/QuickStartGuide';
import { ClinicSection } from '../components/ClinicSection';
import { CashCompareSection } from '../components/CashCompareSection';
import { BulkDataModal } from '../components/BulkDataModal';
import { ApiPilotModal } from '../components/ApiPilotModal';

const OWNERSHIP_CHIPS = [
  { id: 'all', label: 'All Hospitals' },
  { id: 'childrens', label: "Children's Hospitals" },
  { id: 'nonprofit_free', label: 'Free Care Required (Non-Profit)' },
  { id: 'nonprofit_public', label: 'Non-Profit & Public' },
  { id: 'fair_price', label: 'Fair-Price Leaders (≤3x + Aid)' },
  { id: 'for_profit', label: 'For-Profit' },
];

export function ZipLookupPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQ = searchParams.get('q') || BRAND.defaultQuery;
  const initialRadius = Number(searchParams.get('radius')) || BRAND.defaultRadius;

  const [inputValue, setInputValue] = useState(initialQ);
  const [activeQuery, setActiveQuery] = useState(initialQ);
  const [radius, setRadius] = useState<number>(initialRadius);
  const [mode, setMode] = useState<'patient' | 'employer'>('patient');
  const [ownership, setOwnership] = useState('all');
  const [erOnly, setErOnly] = useState(true);
  const [sort, setSort] = useState('markup_asc');

  // Income personalizer state
  const [incomeOpen, setIncomeOpen] = useState(false);
  const [householdSize, setHouseholdSize] = useState(4);
  const [annualIncome, setAnnualIncome] = useState(62000);

  // Cash compare CPT
  const [selectedCpt, setSelectedCpt] = useState('99284');

  // Data state
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [catalog, setCatalog] = useState<ProcedureCatalogItem[]>([]);
  const [statesData, setStatesData] = useState<StateCoverageRow[]>([]);
  const [lookup, setLookup] = useState<LookupResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // UI feedback
  const [linkCopied, setLinkCopied] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [pilotModalOpen, setPilotModalOpen] = useState(false);

  // Sync URL query param updates (e.g. clicking a state row from /states)
  useEffect(() => {
    const paramQ = searchParams.get('q');
    const paramR = Number(searchParams.get('radius'));
    if (paramQ && paramQ !== activeQuery) {
      setInputValue(paramQ);
      setActiveQuery(paramQ);
    }
    if ([10, 25, 50, 100].includes(paramR) && paramR !== radius) {
      setRadius(paramR);
    }
  }, [searchParams]);

  // Load summary + procedure catalog + states coverage once
  useEffect(() => {
    fetchSummary().then(setSummary).catch(() => {});
    fetchProcedureCatalog().then(setCatalog).catch(() => {});
    fetchStatesCoverage().then(setStatesData).catch(() => {});
  }, []);

  // Load lookup whenever query/filters change
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchLookup({
      q: activeQuery,
      radius,
      ownership,
      erOnly,
      generalClinicsOnly: true,
      sort,
    })
      .then((data) => {
        if (!cancelled) {
          setLookup(data);
          document.title = `Fair-Price Care & 340B FQHCs (${data.resolvedZip ?? data.query}) | ${BRAND.name}`;
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Lookup failed');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeQuery, radius, ownership, erOnly, sort]);

  function executeSearch(nextQ: string, nextRadius = radius) {
    const clean = nextQ.trim() || BRAND.defaultQuery;
    setInputValue(clean);
    setActiveQuery(clean);
    setRadius(nextRadius);
    setSearchParams({ q: clean, radius: String(nextRadius) });
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    executeSearch(inputValue, radius);
  }

  async function handleShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }

  return (
    <div className="space-y-8">
      {/* HERO SECTION */}
      <section className="ledger-card p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge-teal rounded-full px-3 py-1 text-xs font-semibold">
            Free Public Tool · Official Federal Hospital &amp; Clinic Data
          </span>
          <span className="badge-neutral rounded-full px-3 py-1 font-mono-code text-xs tabular-nums">
            {summary
              ? `${summary.totalClinics} Clinics · ${summary.totalHospitals} Hospitals · ${BRAND.regionLabel}`
              : BRAND.regionLabel}
          </span>
        </div>

        <h1 className="mt-4 max-w-3xl text-2xl font-extrabold tracking-tight sm:text-4xl">
          Pay Less for Hospitals, Checkups &amp; Prescriptions Near You
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--ink-muted)' }}>
          Compare real federal hospital markups, free charity-care income limits (IRS §501(r)), upfront cash prices across 108 procedures, and HRSA 340B community clinics across{' '}
          <strong style={{ color: 'var(--ink)' }}>Nevada, California, and Arizona</strong>.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleFormSubmit} className="mt-5 flex flex-col gap-2.5 lg:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--ink-muted)' }}
            />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter NV/CA/AZ ZIP (e.g. 89101), City (Phoenix, AZ), State, or Hospital..."
              aria-label="Search ZIP, city, state, or hospital in Nevada, California, or Arizona"
              className="input-ledger w-full py-2.5 pr-9 pl-10 text-sm"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => setInputValue('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 hover:opacity-80"
                style={{ color: 'var(--ink-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={radius}
              onChange={(e) => {
                const r = Number(e.target.value);
                setRadius(r);
                setSearchParams({ q: activeQuery, radius: String(r) });
              }}
              aria-label="Search radius"
              className="input-ledger px-3 py-2.5 text-sm font-medium"
            >
              <option value={10}>10 mi</option>
              <option value={25}>25 mi</option>
              <option value={50}>50 mi</option>
              <option value={100}>100 mi</option>
            </select>

            <button type="submit" className="btn-primary flex-1 px-5 py-2.5 text-sm sm:flex-none">
              Find Care
            </button>

            <button
              type="button"
              onClick={handleShareLink}
              className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium"
            >
              {linkCopied ? <Check className="h-4 w-4" style={{ color: 'var(--ok)' }} /> : <Share2 className="h-4 w-4" />}
              {linkCopied ? 'Link Copied ✓' : 'Share Link'}
            </button>
          </div>
        </form>

        {/* Live Result Banner or Out-of-Region Notice */}
        {lookup && !lookup.outOfRegionNotice && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm"
            style={{ backgroundColor: 'var(--ok-soft)', border: '1px solid var(--ok-border)' }}
          >
            <div className="font-semibold" style={{ color: 'var(--ok)' }}>
              ✓ {lookup.resolvedLabel} · {lookup.kpis.clinicCount} clinics · {lookup.kpis.totalHospitals} hospitals ↓
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link to="/bill-check" className="font-semibold hover:underline" style={{ color: 'var(--ink)' }}>
                Lower a Hospital Bill ↓
              </Link>
              <span style={{ color: 'var(--hairline)' }}>·</span>
              <a href="#fqhc-section" className="hover:underline" style={{ color: 'var(--ink)' }}>
                Cheaper Meds &amp; Clinics ({lookup.kpis.clinicCount}) ↓
              </a>
              <span style={{ color: 'var(--hairline)' }}>·</span>
              <a href="#cash-compare-section" className="hover:underline" style={{ color: 'var(--ink)' }}>
                Compare Cash Prices (MRI / ER / CT) ↓
              </a>
            </div>
          </div>
        )}

        {lookup?.outOfRegionNotice && (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-lg p-3.5 text-xs sm:text-sm"
            style={{ backgroundColor: 'var(--warn-soft)', border: '1px solid var(--warn-border)', color: 'var(--warn)' }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">{lookup.outOfRegionNotice}</div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {(['NV', 'CA', 'AZ'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => executeSearch(st)}
                    className="badge-neutral rounded-full px-2.5 py-0.5 text-xs font-semibold hover:opacity-90"
                  >
                    Explore {BRAND.stateNames[st]} ({st}) →
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Preset Try Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 font-medium" style={{ color: 'var(--ink-muted)' }}>
            Try:
          </span>
          {BRAND.presetLocations.map((preset) => (
            <button
              key={preset.q}
              type="button"
              onClick={() => executeSearch(preset.q)}
              className="badge-neutral rounded-full px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-85"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Segmented Patient vs Employer Switch */}
        <div className="mt-5 inline-flex rounded-xl p-1" style={{ backgroundColor: 'var(--elevated)', border: '1px solid var(--hairline)' }}>
          <button
            type="button"
            onClick={() => setMode('patient')}
            className="rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
            style={{
              backgroundColor: mode === 'patient' ? 'var(--surface)' : 'transparent',
              color: mode === 'patient' ? 'var(--ink)' : 'var(--ink-muted)',
              boxShadow: mode === 'patient' ? '0 1px 2px rgb(0 0 0 / 0.15)' : 'none',
            }}
          >
            For Patients &amp; Families
          </button>
          <button
            type="button"
            onClick={() => setMode('employer')}
            className="rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:text-sm"
            style={{
              backgroundColor: mode === 'employer' ? 'var(--surface)' : 'transparent',
              color: mode === 'employer' ? 'var(--ink)' : 'var(--ink-muted)',
              boxShadow: mode === 'employer' ? '0 1px 2px rgb(0 0 0 / 0.15)' : 'none',
            }}
          >
            For Employers (Direct Contracts)
          </button>
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="ledger-card p-4 text-sm" style={{ borderColor: 'var(--danger-border)', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      {lookup && (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="ledger-card p-4">
            <div className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Low-Cost Clinics
            </div>
            <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
              {lookup.kpis.clinicCount}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              HRSA 340B FQHC sites
            </div>
          </div>

          <div
            className="ledger-card p-4"
            style={{
              borderColor: lookup.kpis.avgMarkup > 4.5 ? 'var(--danger-border)' : 'var(--warn-border)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Avg. Hospital Markup
            </div>
            <div
              className="mt-1 font-mono-code text-2xl font-bold tabular-nums"
              style={{ color: lookup.kpis.avgMarkup > 4.5 ? 'var(--danger)' : 'var(--warn)' }}
            >
              {lookup.kpis.avgMarkup ? `${lookup.kpis.avgMarkup.toFixed(2)}x` : '—'}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Chargemaster vs. actual cost
            </div>
          </div>

          <div className="ledger-card p-4">
            <div className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Free-Care Hospitals
            </div>
            <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
              {lookup.kpis.freeCareHospitalCount}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Non-profit &amp; public (§501(r))
            </div>
          </div>

          <div className="ledger-card p-4">
            <div className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Clinic Networks
            </div>
            <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums">
              {lookup.kpis.clinicNetworkCount}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Parent HRSA grantees
            </div>
          </div>
        </section>
      )}

      {/* NEW HERE 30-SECOND GUIDE */}
      <QuickStartGuide />

      {/* SECTION 1: CLINICS */}
      {lookup && (
        <ClinicSection
          mode={mode}
          clinics={lookup.clinics}
          grantees={lookup.grantees}
          onOpenExportModal={() => setExportModalOpen(true)}
        />
      )}

      {/* SECTION 2: LOCAL HOSPITALS */}
      {lookup && (
        <section id="hospital-section" className="scroll-mt-20 space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                Section 2 · CMS HCRIS &amp; IRS §501(r) Hospital Ledger
              </div>
              <h2 className="mt-1 text-xl font-bold">
                {mode === 'employer'
                  ? `Chargemaster Markup & 120%-of-Medicare Fit (${lookup.hospitals.length})`
                  : `Local Hospitals — Markup, Free Care & Cash Prices (${lookup.hospitals.length})`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="btn-outline inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={erOnly}
                  onChange={(e) => setErOnly(e.target.checked)}
                  className="accent-teal-500"
                />
                ER Hospitals Only
              </label>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort hospitals"
                className="input-ledger px-3 py-1.5 text-xs font-medium"
              >
                <option value="markup_asc">Lowest Markup First (Fairer)</option>
                <option value="charity_desc">Most Free/Charity Care First</option>
                <option value="distance_asc">Closest to You</option>
                <option value="markup_desc">Highest Markup First</option>
              </select>
            </div>
          </div>

          {/* Ownership Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {OWNERSHIP_CHIPS.map((chip) => {
              const active = ownership === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setOwnership(chip.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    active ? 'badge-teal font-semibold' : 'badge-neutral hover:opacity-90'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Expandable Personalize Free-Care Cutoffs by Income */}
          <div className="ledger-card p-4">
            <button
              type="button"
              onClick={() => setIncomeOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <div>
                  <span className="text-sm font-bold">Personalize Free-Care Cutoffs by Income</span>
                  <span className="ml-2 font-mono-code text-xs" style={{ color: 'var(--ink-muted)' }}>
                    Family of {householdSize} · {formatCurrency(annualIncome)}/yr
                  </span>
                </div>
              </div>
              {incomeOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {incomeOpen && (
              <div className="broadsheet-rule mt-4 grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
                <div>
                  <div className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                    Household Size
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setHouseholdSize(sz)}
                        className={`rounded-lg px-3 py-1.5 font-mono-code text-xs font-semibold ${
                          householdSize === sz ? 'btn-primary' : 'btn-outline'
                        }`}
                      >
                        {sz === 6 ? '6+' : sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--ink-muted)' }}>Annual Gross Household Income</span>
                    <span className="font-mono-code font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                      {formatCurrency(annualIncome)}/yr
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <input
                      type="range"
                      min={10000}
                      max={200000}
                      step={1000}
                      value={annualIncome}
                      onChange={(e) => setAnnualIncome(Number(e.target.value))}
                      aria-label="Annual income slider"
                      className="flex-1 accent-teal-500"
                    />
                    <input
                      type="number"
                      min={0}
                      max={500000}
                      step={1000}
                      value={annualIncome}
                      onChange={(e) => setAnnualIncome(Math.max(0, Number(e.target.value) || 0))}
                      aria-label="Annual income input"
                      className="input-ledger w-28 px-2.5 py-1 font-mono-code text-xs tabular-nums"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Side-by-Side Cash Price Comparison */}
          {catalog.length > 0 && (
            <CashCompareSection
              hospitals={lookup.hospitals}
              catalog={catalog}
              selectedCpt={selectedCpt}
              onSelectCpt={setSelectedCpt}
            />
          )}

          {/* Hospital Ledger Table */}
          <div className="ledger-card overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
                Loading verified NV · CA · AZ hospital records...
              </div>
            ) : lookup.hospitals.length === 0 ? (
              <div className="p-8 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
                No hospitals match the selected filters in this area. Try selecting “All Hospitals” or widening the radius.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr
                      className="border-b text-[11px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: 'var(--elevated)',
                        borderColor: 'var(--hairline)',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <th className="px-4 py-3">Hospital &amp; Location</th>
                      <th className="px-4 py-3">Type &amp; Financial Aid</th>
                      <th className="px-4 py-3">
                        {mode === 'employer' ? 'Markup & 120%-Medicare Fit' : 'Sticker Price Markup'}
                      </th>
                      <th className="px-4 py-3 text-right">Free / Charity Care</th>
                      <th className="px-4 py-3 text-right">Distance / Rating</th>
                      <th className="px-4 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lookup.hospitals.map((h) => {
                      const tier = markupTier(h.markupRatio);
                      const barPct = Math.min(100, Math.round((h.markupRatio / 9.5) * 100));
                      const eligibility = evaluateCharityEligibility({
                        annualIncome,
                        householdSize,
                        freeCareFplPct: h.freeCareFplPct,
                        discountCareFplPct: h.discountCareFplPct,
                      });
                      const freeCap = h.freeCareFplPct ? getFplThreshold(householdSize, h.freeCareFplPct) : null;

                      return (
                        <tr
                          key={h.entityId}
                          className="border-b transition-colors hover:bg-white/[0.02]"
                          style={{ borderColor: 'var(--hairline)' }}
                        >
                          {/* Hospital & Location */}
                          <td className="max-w-[260px] px-4 py-4 align-top">
                            <Link
                              to={`/hospitals/${encodeURIComponent(h.entityId)}`}
                              className="font-bold uppercase leading-snug tracking-tight hover:underline"
                            >
                              {h.name}
                            </Link>
                            <div className="mt-1 font-mono-code text-xs" style={{ color: 'var(--ink-muted)' }}>
                              {h.city.toUpperCase()}, {h.state} {h.zip} · {h.phone}
                            </div>
                          </td>

                          {/* Type & Financial Aid */}
                          <td className="px-4 py-4 align-top">
                            <div className="text-xs font-medium">{h.ownership}</div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {incomeOpen && eligibility.status === 'free' && (
                                <span className="badge-patient-first rounded-md px-2 py-0.5 text-[11px] font-semibold">
                                  {eligibility.badgeText}
                                </span>
                              )}
                              {incomeOpen && eligibility.status === 'discounted' && (
                                <span className="badge-teal rounded-md px-2 py-0.5 text-[11px] font-semibold">
                                  {eligibility.badgeText}
                                </span>
                              )}
                              {!incomeOpen && freeCap && (
                                <span className="badge-patient-first rounded-md px-2 py-0.5 text-[11px] font-medium">
                                  Free care ≤{formatCurrency(freeCap)}/yr (Family of {householdSize})
                                </span>
                              )}
                              {h.ownership === 'Non-Profit' && (
                                <span className="badge-teal rounded-md px-2 py-0.5 text-[11px] font-medium">
                                  Free Care Required (501r)
                                </span>
                              )}
                              {h.charityCarePct >= 3.0 && (
                                <span className="badge-patient-first rounded-md px-2 py-0.5 text-[11px] font-medium">
                                  High Charity Care
                                </span>
                              )}
                              {h.erCashPrice !== null && (
                                <span className="badge-teal rounded-md px-2 py-0.5 font-mono-code text-[11px] font-semibold tabular-nums">
                                  ER Cash {formatCashShort(h.erCashPrice)}
                                </span>
                              )}
                              {h.hasEr && (
                                <span className="badge-neutral rounded-md px-1.5 py-0.5 font-mono-code text-[10px]">
                                  ER
                                </span>
                              )}
                              {h.policyUrl ? (
                                <a
                                  href={h.policyUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="badge-neutral inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] hover:underline"
                                  style={{ color: 'var(--accent)' }}
                                >
                                  Financial Aid Policy <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              ) : (
                                <Link
                                  to={`/hospitals/${encodeURIComponent(h.entityId)}`}
                                  className="badge-neutral inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] hover:underline"
                                  style={{ color: 'var(--accent)' }}
                                >
                                  Find Aid Policy <ExternalLink className="h-2.5 w-2.5" />
                                </Link>
                              )}
                            </div>
                          </td>

                          {/* Sticker Price Markup */}
                          <td className="px-4 py-4 align-top">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 font-mono-code text-xs font-bold tabular-nums ${
                                tier === 'low'
                                  ? 'badge-patient-first'
                                  : tier === 'moderate'
                                    ? 'badge-moderate'
                                    : 'badge-high-markup'
                              }`}
                            >
                              {h.markupRatio.toFixed(2)}x
                            </span>
                            <div className="mt-1 font-mono-code text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                              ${h.markupRatio.toFixed(2)} per $1 cost
                            </div>
                            <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--elevated)' }}>
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${barPct}%`,
                                  backgroundColor:
                                    tier === 'low' ? 'var(--ok)' : tier === 'moderate' ? 'var(--warn)' : 'var(--danger)',
                                }}
                              />
                            </div>
                            {mode === 'employer' && (
                              <div className="mt-1.5 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                                120% Medicare: {h.employer120MedicareFit}
                              </div>
                            )}
                          </td>

                          {/* Free / Charity Care */}
                          <td className="px-4 py-4 text-right align-top font-mono-code text-xs tabular-nums">
                            <div className="text-sm font-bold">{h.charityCarePct.toFixed(1)}%</div>
                            <div className="mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                              {formatCompactUsd(h.charityCareUsd)} charity
                            </div>
                            <div className="mt-0.5 font-medium" style={{ color: 'var(--danger)' }}>
                              {formatCompactUsd(h.badDebtUsd)} bad debt
                            </div>
                            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                              ${h.aidPerBadDebtDollar.toFixed(2)} aid / $1 bad debt
                            </div>
                          </td>

                          {/* Distance / Rating */}
                          <td className="px-4 py-4 text-right align-top font-mono-code text-xs tabular-nums">
                            {h.distanceMiles !== undefined ? (
                              <div className="font-semibold">{h.distanceMiles} mi</div>
                            ) : (
                              <div className="font-semibold">{h.state}</div>
                            )}
                            <div className="mt-1" style={{ color: 'var(--ink-muted)' }}>
                              {renderStars(h.cmsRating)}
                            </div>
                          </td>

                          {/* View Detail */}
                          <td className="px-4 py-4 text-right align-top">
                            <Link
                              to={`/hospitals/${encodeURIComponent(h.entityId)}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                              style={{ color: 'var(--accent)' }}
                            >
                              View <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Smooth scroll cue icon imported check */}
      <span className="sr-only">
        <ArrowDown />
      </span>

      <BulkDataModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        onOpenApiPilot={() => setPilotModalOpen(true)}
        statesData={statesData}
      />
      <ApiPilotModal open={pilotModalOpen} onClose={() => setPilotModalOpen(false)} />
    </div>
  );
}

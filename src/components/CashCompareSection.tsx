import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronDown, ChevronUp, Share2, Check, ExternalLink, ArrowRight } from 'lucide-react';
import type { HospitalItem, ProcedureCatalogItem } from '../types/api';
import { formatCurrency } from '../lib/format';

interface CashCompareSectionProps {
  hospitals: HospitalItem[];
  catalog: ProcedureCatalogItem[];
  selectedCpt: string;
  onSelectCpt: (cpt: string) => void;
}

export function CashCompareSection({
  hospitals,
  catalog,
  selectedCpt,
  onSelectCpt,
}: CashCompareSectionProps) {
  const [searchInput, setSearchInput] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState('');
  const [spreadCopied, setSpreadCopied] = useState(false);

  const quickPills = useMemo(() => catalog.filter((p) => p.quickPill), [catalog]);
  const selectedProc = useMemo(
    () => catalog.find((p) => p.cpt === selectedCpt) ?? catalog[0],
    [catalog, selectedCpt]
  );

  const groupedCatalog = useMemo(() => {
    const q = drawerFilter.trim().toLowerCase();
    const filtered = q
      ? catalog.filter(
          (p) =>
            p.cpt.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.synonyms.some((s) => s.toLowerCase().includes(q))
        )
      : catalog;
    const map = new Map<string, ProcedureCatalogItem[]>();
    for (const p of filtered) {
      const arr = map.get(p.category) ?? [];
      arr.push(p);
      map.set(p.category, arr);
    }
    return Array.from(map.entries());
  }, [catalog, drawerFilter]);

  const rankedHospitals = useMemo(() => {
    return hospitals
      .filter((h) => h.prices && h.prices[selectedCpt])
      .map((h) => ({
        hospital: h,
        price: h.prices[selectedCpt],
      }))
      .sort((a, b) => a.price.cashPrice - b.price.cashPrice);
  }, [hospitals, selectedCpt]);

  const spreadStats = useMemo(() => {
    if (rankedHospitals.length < 2) return null;
    const min = rankedHospitals[0].price.cashPrice;
    const max = rankedHospitals[rankedHospitals.length - 1].price.cashPrice;
    const diff = max - min;
    const ratio = min > 0 ? Number((max / min).toFixed(1)) : 1;
    return { min, max, diff, ratio };
  }, [rankedHospitals]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchInput.trim().toLowerCase();
    if (!q) return;
    const match = catalog.find(
      (p) =>
        p.cpt.toLowerCase() === q ||
        p.name.toLowerCase().includes(q) ||
        p.synonyms.some((s) => s.toLowerCase().includes(q))
    );
    if (match) {
      onSelectCpt(match.cpt);
      setDrawerOpen(false);
    } else {
      setDrawerFilter(searchInput);
      setDrawerOpen(true);
    }
  }

  async function handleShareSpread() {
    const text = spreadStats
      ? `${selectedProc?.name} (CPT ${selectedCpt}) cash price spread: ${formatCurrency(spreadStats.min)} to ${formatCurrency(spreadStats.max)} (${spreadStats.ratio}x) — ${window.location.href}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setSpreadCopied(true);
    setTimeout(() => setSpreadCopied(false), 2000);
  }

  return (
    <div id="cash-compare-section" className="ledger-card scroll-mt-24 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold">Side-by-Side Cash Price Comparison</h3>
            {spreadStats && (
              <span className="badge-high-markup rounded-full px-2.5 py-0.5 font-mono-code text-xs font-semibold tabular-nums">
                Up to {formatCurrency(spreadStats.diff)} spread ({spreadStats.ratio}x)
              </span>
            )}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
            Compare published CMS MRF upfront self-pay cash prices &amp; insurer negotiated bands across nearby hospitals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShareSpread}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
          >
            {spreadCopied ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} /> : <Share2 className="h-3.5 w-3.5" />}
            {spreadCopied ? 'Spread Copied ✓' : 'Share Price Spread'}
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="btn-outline-teal inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            All {catalog.length} Procedures
            {drawerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Procedure Search + Quick Pills */}
      <form onSubmit={handleSearchSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--ink-muted)' }}
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search procedure or 5-digit CPT code (e.g. 70551, Knee MRI, Colonoscopy)..."
            className="input-ledger w-full py-2 pr-3 pl-9 text-xs sm:text-sm"
          />
        </div>
        <button type="submit" className="btn-primary px-4 py-2 text-xs sm:text-sm">
          Compare CPT
        </button>
      </form>

      {/* Quick Procedure Pills */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {quickPills.map((p) => {
          const active = p.cpt === selectedCpt;
          return (
            <button
              key={p.cpt}
              type="button"
              onClick={() => onSelectCpt(p.cpt)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                active ? 'badge-teal font-semibold' : 'badge-neutral hover:opacity-90'
              }`}
            >
              {p.name}
            </button>
          );
        })}
      </div>

      {/* All 108 Procedures Categorized Drawer */}
      {drawerOpen && (
        <div className="ledger-card-elevated mt-4 p-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="text-xs font-bold">
              All {catalog.length} CMS Shoppable Services (Grouped by Category)
            </div>
            <input
              type="text"
              value={drawerFilter}
              onChange={(e) => setDrawerFilter(e.target.value)}
              placeholder="Filter 108 procedures..."
              className="input-ledger w-full px-2.5 py-1.5 text-xs sm:w-64"
            />
          </div>
          <div className="mt-3 max-h-72 space-y-4 overflow-y-auto pr-1">
            {groupedCatalog.map(([category, items]) => (
              <div key={category}>
                <div className="font-mono-code text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  {category} ({items.length})
                </div>
                <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <button
                      key={item.cpt}
                      type="button"
                      onClick={() => {
                        onSelectCpt(item.cpt);
                        setDrawerOpen(false);
                      }}
                      className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors"
                      style={{
                        backgroundColor: item.cpt === selectedCpt ? 'var(--accent-soft)' : 'var(--surface)',
                        border: `1px solid ${item.cpt === selectedCpt ? 'var(--accent-border)' : 'var(--hairline)'}`,
                      }}
                    >
                      <span className="truncate font-medium">{item.name}</span>
                      <span className="font-mono-code shrink-0 text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        {item.cpt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Procedure Summary */}
      {selectedProc && (
        <div className="broadsheet-rule mt-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-bold">{selectedProc.name}</span>{' '}
              <span className="font-mono-code" style={{ color: 'var(--ink-muted)' }}>
                · CPT {selectedProc.cpt} · {selectedProc.category}
              </span>
            </div>
            <span className="font-mono-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              {rankedHospitals.length} hospitals with live cash rates
            </span>
          </div>

          {rankedHospitals.length === 0 ? (
            <div className="mt-3 text-xs" style={{ color: 'var(--ink-muted)' }}>
              No published MRF cash prices for CPT {selectedCpt} in the current filter selection.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {rankedHospitals.slice(0, 6).map(({ hospital, price }, idx) => (
                <div key={hospital.entityId} className="ledger-card-elevated flex flex-col justify-between p-3.5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold leading-snug">{hospital.name}</span>
                      {idx === 0 && (
                        <span className="badge-patient-first shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                          Lowest Cash
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {hospital.city}, {hospital.state}
                      {hospital.distanceMiles !== undefined ? ` · ${hospital.distanceMiles} mi` : ''} · {hospital.ownership}
                    </div>
                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="font-mono-code text-xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                        {formatCurrency(price.cashPrice)}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                        cash · insurer {formatCurrency(price.insurerMin)}–{formatCurrency(price.insurerMax)}
                      </span>
                    </div>
                  </div>

                  <div className="broadsheet-rule mt-3 flex flex-wrap items-center gap-2 pt-2.5 text-[11px] font-medium">
                    <Link
                      to={`/bill-check?hospital=${encodeURIComponent(hospital.entityId)}&cpt=${encodeURIComponent(selectedCpt)}`}
                      className="btn-outline-teal px-2 py-1"
                    >
                      Check Bill
                    </Link>
                    {hospital.policyUrl ? (
                      <a
                        href={hospital.policyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline inline-flex items-center gap-1 px-2 py-1"
                      >
                        Aid Policy <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        to={`/hospitals/${encodeURIComponent(hospital.entityId)}`}
                        className="btn-outline inline-flex items-center gap-1 px-2 py-1"
                      >
                        Find Aid <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    <Link
                      to={`/hospitals/${encodeURIComponent(hospital.entityId)}`}
                      className="ml-auto inline-flex items-center gap-0.5 font-semibold hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      All Prices <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

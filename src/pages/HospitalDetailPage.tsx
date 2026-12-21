import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileCheck2,
  Phone,
  Printer,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BRAND } from '../config/brand';
import type { HospitalItem } from '../types/api';
import { fetchHospitalDetail } from '../lib/api';
import { getFplThreshold } from '../lib/fpl';
import { formatCompactUsd, formatCurrency, markupTier, renderStars } from '../lib/format';

export function HospitalDetailPage() {
  const { entityId } = useParams<{ entityId: string }>();
  const [hospital, setHospital] = useState<HospitalItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [householdSize, setHouseholdSize] = useState(4);
  const [citationsOpen, setCitationsOpen] = useState(true);
  const [scriptCopied, setScriptCopied] = useState(false);
  const [procSearch, setProcSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    if (!entityId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchHospitalDetail(entityId)
      .then((data) => {
        if (!cancelled) {
          setHospital(data);
          document.title = `${data.name} (${data.state}) | ${BRAND.name}`;
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Hospital not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entityId]);

  const priceList = useMemo(() => {
    if (!hospital) return [];
    return Object.values(hospital.prices).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  }, [hospital]);

  const categories = useMemo(() => {
    const set = new Set(priceList.map((p) => p.category));
    return ['All', ...Array.from(set)];
  }, [priceList]);

  const filteredPrices = useMemo(() => {
    const q = procSearch.trim().toLowerCase();
    return priceList.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.cpt.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [priceList, procSearch, selectedCategory]);

  if (loading) {
    return (
      <div className="ledger-card p-8 text-center text-sm" style={{ color: 'var(--ink-muted)' }}>
        Loading hospital financial ledger &amp; CMS MRF rates...
      </div>
    );
  }

  if (error || !hospital) {
    return (
      <div className="ledger-card space-y-4 p-8 text-center">
        <h1 className="text-xl font-bold">Hospital Record Not Found</h1>
        <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
          {error ?? 'This facility is not in the Nevada, California, and Arizona dataset.'}
        </p>
        <Link to="/" className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm">
          <ArrowLeft className="h-4 w-4" /> Return to ZIP Lookup
        </Link>
      </div>
    );
  }

  const tier = markupTier(hospital.markupRatio);
  const freeDollarCap = hospital.freeCareFplPct ? getFplThreshold(householdSize, hospital.freeCareFplPct) : null;
  const discountDollarCap = hospital.discountCareFplPct
    ? getFplThreshold(householdSize, hospital.discountCareFplPct)
    : null;

  const phoneScript = `Hello, I am calling ${hospital.name} Patient Financial Services (${hospital.phone}). I would like to apply for your IRS Section 501(r) Financial Assistance Policy${
    hospital.freeCareFplPct ? ` (100% free care up to ${hospital.freeCareFplPct}% FPL)` : ''
  }. Please send me the plain-language summary and application, confirm my account is on hold from Extraordinary Collection Actions (ECAs), and provide an itemized CPT bill with your published CMS self-pay cash rates.`;

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(phoneScript);
    } catch {
      // ignore
    }
    setScriptCopied(true);
    setTimeout(() => setScriptCopied(false), 2000);
  }

  return (
    <div className="action-sheet-paper space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/?q=${encodeURIComponent(hospital.zip)}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to ZIP Lookup
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/?q=${encodeURIComponent(hospital.zip)}`}
            className="btn-outline px-3 py-1.5 text-xs font-medium"
          >
            Compare ZIP {hospital.zip}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save Billing Sheet
          </button>
          <Link
            to={`/bill-check?hospital=${encodeURIComponent(hospital.entityId)}`}
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 text-xs sm:text-sm"
          >
            Check My Bill / Free Care <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Hospital Header Card */}
      <section className="ledger-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge-teal rounded-full px-2.5 py-0.5 text-xs font-semibold">{hospital.ownership}</span>
          {hospital.isChildrens && (
            <span className="badge-patient-first rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Children&apos;s Hospital
            </span>
          )}
          <span className="badge-neutral rounded-full px-2.5 py-0.5 font-mono-code text-xs">
            CMS CCN {hospital.ccn}
          </span>
          <span className="badge-neutral rounded-full px-2.5 py-0.5 font-mono-code text-xs">
            {renderStars(hospital.cmsRating)}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{hospital.name}</h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
          <span>{hospital.address}</span>
          <a href={`tel:${hospital.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 font-medium hover:underline" style={{ color: 'var(--accent)' }}>
            <Phone className="h-3.5 w-3.5" /> {hospital.phone}
          </a>
          {hospital.systemName && <span>System: {hospital.systemName}</span>}
        </div>

        {/* 4 Financial KPIs */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="ledger-card-elevated p-4">
            <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Sticker Price Markup
            </div>
            <div
              className="mt-1 font-mono-code text-2xl font-bold tabular-nums"
              style={{ color: tier === 'low' ? 'var(--ok)' : tier === 'moderate' ? 'var(--warn)' : 'var(--danger)' }}
            >
              {hospital.markupRatio.toFixed(2)}x
            </div>
            <div className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              ${hospital.markupRatio.toFixed(2)} billed per $1 actual cost
            </div>
          </div>

          <div className="ledger-card-elevated p-4">
            <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Charity Care vs. Bad Debt
            </div>
            <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums">
              {hospital.charityCarePct.toFixed(1)}%
            </div>
            <div className="mt-0.5 font-mono-code text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              {formatCompactUsd(hospital.charityCareUsd)} charity ·{' '}
              <span style={{ color: 'var(--danger)' }}>{formatCompactUsd(hospital.badDebtUsd)} bad debt</span>
            </div>
          </div>

          <div className="ledger-card-elevated p-4">
            <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Operating Margin (HCRIS)
            </div>
            <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
              {hospital.operatingMarginPct >= 0 ? '+' : ''}
              {hospital.operatingMarginPct.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Employer 120%-Medicare: <strong>{hospital.employer120MedicareFit}</strong>
            </div>
          </div>

          <div className="ledger-card-elevated p-4">
            <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Billed vs. Operating Cost
            </div>
            <div className="mt-1 font-mono-code text-xl font-bold tabular-nums">
              {formatCompactUsd(hospital.billedChargesUsd)}
            </div>
            <div className="mt-0.5 font-mono-code text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
              vs. {formatCompactUsd(hospital.operatingCostUsd)} operating cost
            </div>
          </div>
        </div>
      </section>

      {/* Verified IRS §501(r) Policy Checker */}
      <section className="ledger-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <FileCheck2 className="h-5 w-5" style={{ color: 'var(--accent)' }} />
              <h2 className="text-lg font-bold">Verified IRS §501(r) Financial Assistance Policy</h2>
              {hospital.verified501rPdf && (
                <span className="badge-patient-first rounded-full px-2.5 py-0.5 text-xs font-semibold">
                  Verified PDF Policy
                </span>
              )}
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
              {hospital.freeCareFplPct
                ? `Free care ≤${hospital.freeCareFplPct}% FPL`
                : 'Free-care cutoff unverified'}
              {hospital.discountCareFplPct ? ` · Sliding-scale discount ≤${hospital.discountCareFplPct}% FPL` : ''}
              {hospital.policyPdfSha256 ? ` · SHA-256 ${hospital.policyPdfSha256.slice(0, 12)}` : ''}
            </p>
          </div>
          {hospital.policyUrl && (
            <a
              href={hospital.policyUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-outline-teal inline-flex w-fit items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            >
              Official Policy Page <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {/* Household Size Income Translator */}
        <div className="ledger-card-elevated mt-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold">2026 Household Income Cutoff Translator</div>
              <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Select your household size to see exact annual gross income limits for this hospital:
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setHouseholdSize(sz)}
                  className={`rounded-md px-2.5 py-1 font-mono-code text-xs font-semibold ${
                    householdSize === sz ? 'btn-primary' : 'btn-outline'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg p-3" style={{ backgroundColor: 'var(--ok-soft)', border: '1px solid var(--ok-border)' }}>
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--ok)' }}>
                100% Free Care Cutoff (Family of {householdSize})
              </div>
              <div className="mt-1 font-mono-code text-xl font-bold tabular-nums">
                {freeDollarCap ? `≤ ${formatCurrency(freeDollarCap)}/yr` : 'Contact Financial Counseling'}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                {hospital.freeCareFplPct ? `${hospital.freeCareFplPct}% of 2026 HHS Federal Poverty Level` : 'Policy threshold pending audit'}
              </div>
            </div>

            <div className="rounded-lg p-3" style={{ backgroundColor: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}>
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--accent)' }}>
                Discounted Care Cutoff (Family of {householdSize})
              </div>
              <div className="mt-1 font-mono-code text-xl font-bold tabular-nums">
                {discountDollarCap ? `≤ ${formatCurrency(discountDollarCap)}/yr` : 'Request AGB / Cash Rate'}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                {hospital.discountCareFplPct ? `${hospital.discountCareFplPct}% FPL sliding-scale / AGB cap` : 'Ask for prompt-pay cash rate'}
              </div>
            </div>
          </div>
        </div>

        {/* Verbatim Citations */}
        {hospital.policyCitations && hospital.policyCitations.length > 0 && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setCitationsOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              Page-Anchored Verbatim Policy Citations ({hospital.policyCitations.length})
              {citationsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {citationsOpen && (
              <div className="mt-2.5 space-y-2.5">
                {hospital.policyCitations.map((c) => (
                  <blockquote
                    key={c.label}
                    className="rounded-lg border-l-2 p-3 text-xs"
                    style={{
                      backgroundColor: 'var(--elevated)',
                      borderLeftColor: 'var(--accent)',
                    }}
                  >
                    <div className="font-mono-code text-[11px] font-semibold">
                      Page {c.page} · {c.label}
                    </div>
                    <p className="mt-1 italic" style={{ color: 'var(--ink-muted)' }}>
                      “{c.quote}”
                    </p>
                  </blockquote>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Copyable Phone Script */}
        <div className="broadsheet-rule mt-5 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold">Ready-to-Read Financial Counseling Phone Script</div>
            <button
              type="button"
              onClick={handleCopyScript}
              className="btn-outline inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium"
            >
              {scriptCopied ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} /> : <Copy className="h-3.5 w-3.5" />}
              {scriptCopied ? 'Script Copied ✓' : 'Copy Phone Script'}
            </button>
          </div>
          <p className="mt-2 rounded-lg p-3 font-mono-code text-xs leading-relaxed" style={{ backgroundColor: 'var(--elevated)', color: 'var(--ink-muted)' }}>
            {phoneScript}
          </p>
        </div>
      </section>

      {/* Official CMS MRF Procedure Prices */}
      <section className="ledger-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold">
              Official CMS MRF Procedure Prices ({priceList.length} Shoppable Services)
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Click any procedure to benchmark a bill or generate a §501(r) &amp; cash-rate dispute letter.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--ink-muted)' }}
            />
            <input
              type="text"
              value={procSearch}
              onChange={(e) => setProcSearch(e.target.value)}
              placeholder="Filter CPT code or procedure..."
              className="input-ledger w-full py-1.5 pr-3 pl-9 text-xs"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                selectedCategory === cat ? 'badge-teal font-semibold' : 'badge-neutral'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {priceList.length === 0 ? (
          <div className="mt-4 text-sm" style={{ color: 'var(--ink-muted)' }}>
            Machine-readable cash prices are pending ingestion for this hospital. You can still use the Bill Check tool to compute §501(r) free-care eligibility and Medicare benchmarks.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b uppercase tracking-wider"
                  style={{ borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
                >
                  <th className="py-2.5 pr-3">CPT</th>
                  <th className="py-2.5 pr-3">Procedure</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3 text-right">Cash Price</th>
                  <th className="py-2.5 pr-3 text-right">Insurer Range</th>
                  <th className="py-2.5 pr-3 text-right">Sticker Charge</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrices.map((p) => (
                  <tr
                    key={p.cpt}
                    className="border-b transition-colors hover:bg-white/[0.02]"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <td className="py-2.5 pr-3 font-mono-code font-semibold tabular-nums">{p.cpt}</td>
                    <td className="py-2.5 pr-3 font-medium">{p.name}</td>
                    <td className="py-2.5 pr-3" style={{ color: 'var(--ink-muted)' }}>
                      {p.category}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-code font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                      {formatCurrency(p.cashPrice)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                      {formatCurrency(p.insurerMin)}–{formatCurrency(p.insurerMax)}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-code tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                      {formatCurrency(p.grossCharge)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Link
                        to={`/bill-check?hospital=${encodeURIComponent(hospital.entityId)}&cpt=${encodeURIComponent(p.cpt)}`}
                        className="font-semibold hover:underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        Check Bill →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

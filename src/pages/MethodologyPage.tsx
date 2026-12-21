import { useEffect, useState } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { SummaryData } from '../types/api';
import { fetchSummary } from '../lib/api';

const FORMULAS = [
  {
    title: 'Sticker Price Markup (CMS HCRIS FY2024)',
    formula: 'Markup Ratio = Total Patient Billed Charges (Worksheet G-3) ÷ Total Operating Costs (Worksheet C)',
    note: 'A 3.50x markup means the hospital charges $3.50 on its chargemaster for every $1.00 of actual clinical and overhead cost.',
  },
  {
    title: 'Charity Care vs. Bad Debt (Worksheet S-10)',
    formula: 'Charity Care % = Uncompensated Cost of Charity Care ÷ Total Operating Costs; Aid/$1 Bad Debt = Charity Care $ ÷ Bad Debt $',
    note: 'Distinguishes proactive financial assistance under IRS §501(r) from unpaid bills written off to collections.',
  },
  {
    title: '340B FQHC Safety-Net Sites (42 U.S.C. § 254b / § 256b)',
    formula: 'Active HRSA Health Center Service Delivery Sites filtered to NV, CA, and AZ',
    note: 'Every listed grantee is required to maintain a 51%+ patient-majority board, sliding-fee discounts, and 340B outpatient prescription access.',
  },
  {
    title: 'ZCTA5 Haversine Distance',
    formula: 'd = 2R · arcsin(√(sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2))), R = 3,958.76 mi',
    note: 'Computes great-circle distance from US Census ZCTA5 centroids across Nevada, California, and Arizona.',
  },
  {
    title: '2026 HHS Federal Poverty Guidelines & State Statutes',
    formula: 'FPL(n) = $16,000 + (n − 1) × $5,700 (Contiguous U.S. including NV, CA, AZ)',
    note: 'Incorporates California Health & Safety Code §127400 (AB 1020) mandating ≤400% FPL charity care at CA hospitals alongside federal IRS §501(r).',
  },
];

export function MethodologyPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);

  useEffect(() => {
    document.title = `Methodology & .gov Sources | ${BRAND.name}`;
    fetchSummary().then(setSummary).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <section className="ledger-card p-5 sm:p-6">
        <span className="badge-teal inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
          <ShieldCheck className="h-3.5 w-3.5" /> Reproducible Federal Methodology · {BRAND.regionLabel}
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Data Sources, Formulas &amp; SHA-256 Verification
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm" style={{ color: 'var(--ink-muted)' }}>
          Every figure displayed in {BRAND.name} is scoped strictly to <strong style={{ color: 'var(--ink)' }}>Nevada, California, and Arizona</strong> for auditability and derived from official federal regulatory filings and machine-readable hospital disclosures.
        </p>

        {summary && (
          <div className="mt-4 flex flex-wrap items-center gap-3 font-mono-code text-xs" style={{ color: 'var(--ink-muted)' }}>
            <span className="badge-neutral rounded-md px-2.5 py-1">
              Publication ID: <strong style={{ color: 'var(--ink)' }}>{summary.publicationId}</strong>
            </span>
            <span className="badge-neutral rounded-md px-2.5 py-1">
              Build Date: <strong style={{ color: 'var(--ink)' }}>{summary.updatedAt}</strong>
            </span>
            <span className="badge-neutral rounded-md px-2.5 py-1">
              Jurisdictions: <strong style={{ color: 'var(--accent)' }}>{summary.states.join(' · ')}</strong>
            </span>
          </div>
        )}
      </section>

      {/* Formulas */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {FORMULAS.map((f) => (
          <div key={f.title} className="ledger-card p-5">
            <h2 className="text-sm font-bold">{f.title}</h2>
            <div
              className="mt-2 rounded-lg p-2.5 font-mono-code text-xs"
              style={{ backgroundColor: 'var(--elevated)', color: 'var(--accent)' }}
            >
              {f.formula}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              {f.note}
            </p>
          </div>
        ))}
      </section>

      {/* SHA-256 Source Checksums */}
      {summary && (
        <section className="ledger-card overflow-hidden">
          <div className="border-b px-5 py-4" style={{ borderColor: 'var(--hairline)' }}>
            <h2 className="text-base font-bold">Verified Federal Source Artifacts &amp; SHA-256 Checksums</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b uppercase tracking-wider"
                  style={{ backgroundColor: 'var(--elevated)', borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
                >
                  <th className="px-5 py-3">Dataset</th>
                  <th className="px-4 py-3">Source Agency</th>
                  <th className="px-4 py-3">Tri-State Scope</th>
                  <th className="px-4 py-3">SHA-256 Digest</th>
                  <th className="px-5 py-3 text-right">Official Link</th>
                </tr>
              </thead>
              <tbody>
                {summary.sources.map((src) => (
                  <tr key={src.file} className="border-b" style={{ borderColor: 'var(--hairline)' }}>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold">{src.name}</div>
                      <div className="font-mono-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                        {src.file}
                      </div>
                    </td>
                    <td className="px-4 py-3.5" style={{ color: 'var(--ink-muted)' }}>
                      {src.agency}
                    </td>
                    <td className="px-4 py-3.5 font-mono-code">{src.records}</td>
                    <td className="px-4 py-3.5 font-mono-code text-[11px]" style={{ color: 'var(--accent)' }}>
                      {src.sha256}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold hover:underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        .gov Source <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

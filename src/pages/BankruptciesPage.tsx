import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale, ArrowRight } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { BankruptcyDataset } from '../types/api';
import { fetchBankruptcies } from '../lib/api';
import { formatCompactUsd, formatCurrency } from '../lib/format';

export function BankruptciesPage() {
  const [scope, setScope] = useState<'ALL' | 'NV' | 'CA' | 'AZ'>('ALL');
  const [creditorFilter, setCreditorFilter] = useState<'all' | 'unnamed' | 'named'>('all');
  const [data, setData] = useState<BankruptcyDataset | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `Medical Bankruptcy Audit (${BRAND.statesLabel}) | ${BRAND.name}`;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchBankruptcies(scope)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const filteredCreditors = useMemo(() => {
    if (!data) return [];
    return data.creditors.filter((c) => {
      if (creditorFilter === 'unnamed') return c.isUnnamedCollector;
      if (creditorFilter === 'named') return !c.isUnnamedCollector;
      return true;
    });
  }, [data, creditorFilter]);

  return (
    <div className="space-y-6">
      <section className="ledger-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="badge-teal inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <Scale className="h-3.5 w-3.5" /> Zero-PII Federal Bankruptcy Audit · {BRAND.statesLabel}
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Medical Debt in Federal Bankruptcy Filings
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm" style={{ color: 'var(--ink-muted)' }}>
              Analysis of public RECAP / PACER Schedule E/F unsecured creditor filings across{' '}
              <strong style={{ color: 'var(--ink)' }}>Nevada, California, and Arizona</strong>—tracking how much unpaid hospital debt is sold to unnamed third-party collectors vs. named hospital systems.
            </p>
          </div>

          <div className="shrink-0">
            <label htmlFor="bankruptcy-scope" className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
              Scope:
            </label>
            <select
              id="bankruptcy-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as 'ALL' | 'NV' | 'CA' | 'AZ')}
              className="input-ledger px-3 py-2 text-xs font-semibold sm:text-sm"
            >
              <option value="ALL">All Audited States (NV · CA · AZ)</option>
              <option value="NV">NV — Nevada (214 E/F · 60.3% med)</option>
              <option value="CA">CA — California (286 E/F · 41.3% med)</option>
              <option value="AZ">AZ — Arizona (184 E/F · 58.7% med)</option>
            </select>
          </div>
        </div>

        {/* 4 KPI Cards */}
        {data && (
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="ledger-card-elevated p-4">
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                RECAP Petitions Scanned
              </div>
              <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums">
                {data.summary.petitionsScanned.toLocaleString()}
              </div>
              <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Zero debtor PII retained
              </div>
            </div>

            <div className="ledger-card-elevated p-4">
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Schedule E/F Filings
              </div>
              <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                {data.summary.scheduleEfFilings.toLocaleString()}
              </div>
              <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Audited unsecured creditor schedules
              </div>
            </div>

            <div className="ledger-card-elevated p-4">
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                With Medical Debt
              </div>
              <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums" style={{ color: 'var(--warn)' }}>
                {data.summary.medicalDebtPct.toFixed(1)}%
              </div>
              <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Of Schedule E/F consumer filings
              </div>
            </div>

            <div className="ledger-card-elevated p-4">
              <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Unnamed Collector Share
              </div>
              <div className="mt-1 font-mono-code text-2xl font-bold tabular-nums" style={{ color: 'var(--danger)' }}>
                {data.summary.unnamedDebtPct.toFixed(1)}%
              </div>
              <div className="mt-0.5 font-mono-code text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                {formatCompactUsd(data.summary.unnamedDebtUsd)} collector vs. {formatCompactUsd(data.summary.namedDebtUsd)} named
              </div>
            </div>
          </div>
        )}
      </section>

      {/* State-by-State Table */}
      {data && (
        <section className="ledger-card overflow-hidden">
          <div className="border-b px-5 py-4" style={{ borderColor: 'var(--hairline)' }}>
            <h2 className="text-base font-bold">Tri-State Breakdown (Nevada · California · Arizona)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b uppercase tracking-wider"
                  style={{ backgroundColor: 'var(--elevated)', borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
                >
                  <th className="px-5 py-3">State</th>
                  <th className="px-4 py-3 text-right">Petitions</th>
                  <th className="px-4 py-3 text-right">Schedule E/F</th>
                  <th className="px-4 py-3 text-right">% Medical Debt</th>
                  <th className="px-4 py-3 text-right">Unnamed Collectors</th>
                  <th className="px-4 py-3 text-right">Named Hospitals</th>
                  <th className="px-4 py-3 text-right">Median Claim</th>
                  <th className="px-5 py-3 text-right">Lookup</th>
                </tr>
              </thead>
              <tbody>
                {data.states.map((s) => (
                  <tr key={s.state} className="border-b hover:bg-white/[0.02]" style={{ borderColor: 'var(--hairline)' }}>
                    <td className="px-5 py-3.5 font-bold">
                      {s.stateName} <span className="font-mono-code font-normal" style={{ color: 'var(--ink-muted)' }}>({s.state})</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-code tabular-nums">{s.petitionsScanned.toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-right font-mono-code tabular-nums">{s.scheduleEfFilings}</td>
                    <td className="px-4 py-3.5 text-right font-mono-code font-bold tabular-nums" style={{ color: 'var(--warn)' }}>
                      {s.medicalDebtPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-code tabular-nums" style={{ color: 'var(--danger)' }}>
                      {formatCompactUsd(s.unnamedDebtUsd)} ({s.unnamedDebtPct.toFixed(1)}%)
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-code tabular-nums">{formatCompactUsd(s.namedDebtUsd)}</td>
                    <td className="px-4 py-3.5 text-right font-mono-code tabular-nums">{formatCurrency(s.medianMedicalClaimUsd)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/?q=${s.state}`}
                        className="inline-flex items-center gap-1 font-semibold hover:underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        Explore {s.state} <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Creditor Breakdown Table */}
      <section className="ledger-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--hairline)' }}>
          <div>
            <h2 className="text-base font-bold">Creditor Breakdown ({filteredCreditors.length})</h2>
            <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Top medical debt collectors, ER staffing groups, air-ambulance firms, and named hospital systems appearing on Schedule E/F.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All Creditors'],
                ['unnamed', 'Unnamed Collectors / Billing'],
                ['named', 'Named Hospital Systems'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCreditorFilter(id)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  creditorFilter === id ? 'badge-teal font-semibold' : 'badge-neutral'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
            Loading audited creditor schedules...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b uppercase tracking-wider"
                  style={{ backgroundColor: 'var(--elevated)', borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
                >
                  <th className="px-5 py-3">Creditor / Entity</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-4 py-3 text-right">Filings</th>
                  <th className="px-5 py-3 text-right">Audited Medical Claims</th>
                </tr>
              </thead>
              <tbody>
                {filteredCreditors.map((c) => (
                  <tr key={c.id} className="border-b hover:bg-white/[0.02]" style={{ borderColor: 'var(--hairline)' }}>
                    <td className="px-5 py-3 font-semibold">{c.creditorName}</td>
                    <td className="px-4 py-3 font-mono-code">{c.state}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--ink-muted)' }}>
                      {c.category}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          c.isUnnamedCollector ? 'badge-high-markup' : 'badge-teal'
                        }`}
                      >
                        {c.isUnnamedCollector ? 'Unnamed / Third-Party' : 'Named Hospital'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-code tabular-nums">{c.filingsCount}</td>
                    <td className="px-5 py-3 text-right font-mono-code font-bold tabular-nums">
                      {formatCurrency(c.totalUsd)}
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

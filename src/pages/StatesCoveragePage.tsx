import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, ArrowRight, CheckCircle2 } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { StateCoverageRow } from '../types/api';
import { fetchStatesCoverage } from '../lib/api';
import { BulkDataModal } from '../components/BulkDataModal';
import { ApiPilotModal } from '../components/ApiPilotModal';

export function StatesCoveragePage() {
  const navigate = useNavigate();
  const [states, setStates] = useState<StateCoverageRow[]>([]);
  const [tab, setTab] = useState<'all' | 'live' | 'high_markup'>('all');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [pilotOpen, setPilotOpen] = useState(false);

  useEffect(() => {
    document.title = `Tri-State Coverage Matrix (${BRAND.statesLabel}) | ${BRAND.name}`;
    fetchStatesCoverage().then(setStates).catch(() => {});
  }, []);

  const filteredStates = useMemo(() => {
    if (tab === 'live') return states.filter((s) => s.status === 'live');
    if (tab === 'high_markup') return states.filter((s) => s.medianMarkup >= 4.0);
    return states;
  }, [states, tab]);

  const totals = useMemo(() => {
    return states.reduce(
      (acc, s) => ({
        clinics: acc.clinics + s.clinics340b,
        hospitals: acc.hospitals + s.hospitalsTotal,
        mrf: acc.mrf + s.hospitalsWithMrf,
        pdf: acc.pdf + s.hospitalsWith501rPdf,
        pacer: acc.pacer + s.pacerFilings,
      }),
      { clinics: 0, hospitals: 0, mrf: 0, pdf: 0, pacer: 0 }
    );
  }, [states]);

  return (
    <div className="space-y-6">
      <section className="ledger-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="badge-teal rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Tri-State Public Data Coverage Matrix · Focused Accuracy
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Nevada, California &amp; Arizona Coverage Matrix
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm" style={{ color: 'var(--ink-muted)' }}>
              {BRAND.name} focuses exclusively on <strong style={{ color: 'var(--ink)' }}>NV, CA, and AZ</strong> so every hospital markup, 108-procedure MRF cash file, verified §501(r) policy PDF, and HRSA 340B FQHC clinic site stays audited and accurate. Click any state row to inspect all facilities.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="btn-primary inline-flex shrink-0 items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
          >
            <Download className="h-4 w-4" /> Export CSV / API Access
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="ledger-card-elevated p-3.5">
            <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Live States</div>
            <div className="mt-1 font-mono-code text-xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
              {states.length} / 3
            </div>
          </div>
          <div className="ledger-card-elevated p-3.5">
            <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>340B Clinics</div>
            <div className="mt-1 font-mono-code text-xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
              {totals.clinics}
            </div>
          </div>
          <div className="ledger-card-elevated p-3.5">
            <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Audited Hospitals</div>
            <div className="mt-1 font-mono-code text-xl font-bold tabular-nums">{totals.hospitals}</div>
          </div>
          <div className="ledger-card-elevated p-3.5">
            <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Live MRF Cash Files</div>
            <div className="mt-1 font-mono-code text-xl font-bold tabular-nums">{totals.mrf}</div>
          </div>
          <div className="ledger-card-elevated p-3.5">
            <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>Verified 501(r) PDFs</div>
            <div className="mt-1 font-mono-code text-xl font-bold tabular-nums">{totals.pdf}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {(
            [
              ['all', `All Tri-State (${states.length})`],
              ['live', `Live Cash + Charity Data (${states.filter((s) => s.status === 'live').length})`],
              ['high_markup', 'Median Markup ≥4.0x'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                tab === id ? 'badge-teal font-semibold' : 'badge-neutral'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="ledger-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr
                className="border-b uppercase tracking-wider"
                style={{ backgroundColor: 'var(--elevated)', borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
              >
                <th className="px-5 py-3">State</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">340B Clinics</th>
                <th className="px-4 py-3 text-right">Hospitals (Non-Profit)</th>
                <th className="px-4 py-3 text-right">Avg Charity %</th>
                <th className="px-4 py-3 text-right">MRF Cash Prices</th>
                <th className="px-4 py-3 text-right">Verified 501(r) PDFs</th>
                <th className="px-4 py-3 text-right">Median Markup</th>
                <th className="px-4 py-3 text-right">PACER / RECAP</th>
                <th className="px-5 py-3 text-right">Open</th>
              </tr>
            </thead>
            <tbody>
              {filteredStates.map((s) => (
                <tr
                  key={s.state}
                  onClick={() => navigate(`/?q=${s.state}`)}
                  className="cursor-pointer border-b transition-colors hover:bg-white/[0.03]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <td className="px-5 py-4 text-sm font-bold">
                    {s.stateName}{' '}
                    <span className="font-mono-code text-xs font-normal" style={{ color: 'var(--ink-muted)' }}>
                      ({s.state})
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="badge-patient-first inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                      <CheckCircle2 className="h-3 w-3" /> Live
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right font-mono-code font-semibold tabular-nums">{s.clinics340b}</td>
                  <td className="px-4 py-4 text-right font-mono-code tabular-nums">
                    {s.hospitalsTotal}{' '}
                    <span style={{ color: 'var(--ink-muted)' }}>({s.nonProfitHospitals} NP)</span>
                  </td>
                  <td className="px-4 py-4 text-right font-mono-code tabular-nums">{s.avgCharityPct.toFixed(1)}%</td>
                  <td className="px-4 py-4 text-right font-mono-code tabular-nums" style={{ color: 'var(--accent)' }}>
                    {s.hospitalsWithMrf} / {s.hospitalsTotal}
                  </td>
                  <td className="px-4 py-4 text-right font-mono-code tabular-nums">
                    {s.hospitalsWith501rPdf} / {s.hospitalsTotal}
                  </td>
                  <td className="px-4 py-4 text-right font-mono-code font-bold tabular-nums" style={{ color: s.medianMarkup >= 4.0 ? 'var(--warn)' : 'var(--ok)' }}>
                    {s.medianMarkup.toFixed(2)}x
                  </td>
                  <td className="px-4 py-4 text-right font-mono-code tabular-nums" style={{ color: 'var(--ok)' }}>
                    ✓ {s.pacerFilings.toLocaleString()} Filings
                  </td>
                  <td className="px-5 py-4 text-right">
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--accent)' }}>
                      Lookup <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <BulkDataModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onOpenApiPilot={() => setPilotOpen(true)}
        statesData={states}
      />
      <ApiPilotModal open={pilotOpen} onClose={() => setPilotOpen(false)} />
    </div>
  );
}

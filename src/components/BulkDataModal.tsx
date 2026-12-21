import { useState } from 'react';
import { X, Download, Check, ArrowRight } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { StateCoverageRow } from '../types/api';

interface BulkDataModalProps {
  open: boolean;
  onClose: () => void;
  onOpenApiPilot: () => void;
  statesData?: StateCoverageRow[];
}

export function BulkDataModal({ open, onClose, onOpenApiPilot, statesData }: BulkDataModalProps) {
  const [downloaded, setDownloaded] = useState(false);

  if (!open) return null;

  function handleDownloadSampleCsv() {
    const headers = [
      'state',
      'state_name',
      'clinics_340b',
      'hospitals_total',
      'nonprofit_hospitals',
      'avg_charity_pct',
      'hospitals_with_mrf',
      'hospitals_with_501r_pdf',
      'median_markup',
      'pacer_filings',
    ];
    const rows = (statesData ?? []).map((s) =>
      [
        s.state,
        s.stateName,
        s.clinics340b,
        s.hospitalsTotal,
        s.nonProfitHospitals,
        s.avgCharityPct,
        s.hospitalsWithMrf,
        s.hospitalsWith501rPdf,
        s.medianMarkup,
        s.pacerFilings,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'westcare-tristate-nv-ca-az-coverage.csv';
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-data-modal-title"
      onClick={onClose}
    >
      <div
        className="ledger-card w-full max-w-xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="badge-teal inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Tri-State Bulk Data Dump &amp; API Access
            </span>
            <h2 id="bulk-data-modal-title" className="mt-2 text-xl font-bold">
              Export NV, CA &amp; AZ Datasets (CSV / JSON / API)
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
              Download structured federal hospital markups, 108-CPT cash prices, verified §501(r) cutoffs, and 340B FQHC clinic networks for Nevada, California, and Arizona.
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-outline p-1.5" aria-label="Close modal">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="ledger-card-elevated p-4">
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              One-Time Tri-State Dump
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums">$299</div>
            <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Full {BRAND.name} NV · CA · AZ Parquet + CSV snapshot (hospitals, 340B clinics, 108 CPT cash &amp; insurer bands).
            </p>
          </div>

          <div className="ledger-card-elevated p-4">
            <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              Combined Suite Bundle
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums">$499</div>
            <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Includes {BRAND.name} Tri-State Dump + RECAP Bankruptcy Schedule E/F Creditor Index for NV, CA &amp; AZ.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg p-3.5" style={{ backgroundColor: 'var(--elevated)', border: '1px solid var(--hairline)' }}>
          <div>
            <div className="text-sm font-semibold">Need live REST API ($1,500/mo) or Press / W-9 access?</div>
            <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Request a scoped pilot or instant API key with SLA guarantees.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenApiPilot();
            }}
            className="btn-outline-teal inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
          >
            API License / Pilot <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {statesData && statesData.length > 0 ? (
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              {downloaded ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              {downloaded ? 'CSV Downloaded' : 'Download NV·CA·AZ Summary CSV'}
            </button>
          ) : (
            <div />
          )}
          <button type="button" onClick={onClose} className="btn-outline px-4 py-2 text-sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

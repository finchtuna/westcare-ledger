import { useState } from 'react';
import {
  Phone,
  ExternalLink,
  Copy,
  Check,
  Building2,
  Pill,
  ChevronDown,
  ChevronUp,
  Download,
} from 'lucide-react';
import type { ClinicItem, GranteeGroup } from '../types/api';

interface ClinicSectionProps {
  mode: 'patient' | 'employer';
  clinics: ClinicItem[];
  grantees: GranteeGroup[];
  onOpenExportModal: () => void;
}

export function ClinicSection({ mode, clinics, grantees, onOpenExportModal }: ClinicSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const [copiedGrant, setCopiedGrant] = useState<string | null>(null);
  const [showRxGuide, setShowRxGuide] = useState(false);
  const [showPlaybook, setShowPlaybook] = useState(false);

  async function copyGrantNumber(grantNumber: string) {
    try {
      await navigator.clipboard.writeText(grantNumber);
    } catch {
      // ignore
    }
    setCopiedGrant(grantNumber);
    setTimeout(() => setCopiedGrant(null), 2000);
  }

  const visibleClinics = showAll ? clinics : clinics.slice(0, 6);

  if (mode === 'employer') {
    return (
      <section id="fqhc-section" className="scroll-mt-20 space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              Section 1 · Direct Primary Care &amp; 340B Networks
            </div>
            <h2 className="mt-1 text-xl font-bold">
              1. Parent Clinic Networks for Direct 340B Contracts ({grantees.length})
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
              Self-funded employers can contract directly with HRSA FQHC grantees for capitated primary care and transparent 340B pharmacy pass-through.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenExportModal}
              className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV / API Access
            </button>
            <button
              type="button"
              onClick={() => setShowPlaybook((v) => !v)}
              className="btn-outline-teal inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
            >
              Employer Playbook
              {showPlaybook ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {showPlaybook && (
          <div className="ledger-card-elevated p-4 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            <strong style={{ color: 'var(--ink)' }}>Direct-Contract Playbook (NV · CA · AZ):</strong> Pair a local HRSA FQHC grantee ($45–$65 PEPM primary care + 340B pharmacy) with a reference-based pricing (RBP) or 120%-of-Medicare direct hospital agreement for facilities scoring ≤3.0x markup below.
          </div>
        )}

        {grantees.length === 0 ? (
          <div className="ledger-card p-6 text-sm" style={{ color: 'var(--ink-muted)' }}>
            No HRSA 340B grantee networks found within this search area. Try expanding the radius to 50 or 100 miles.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {grantees.map((g) => (
              <div key={g.grantNumber} className="ledger-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="badge-teal rounded-full px-2 py-0.5 text-[11px] font-semibold">
                      {g.nearbyCount} nearby / {g.totalCount} total
                    </span>
                    {g.nearestDistanceMiles !== null && (
                      <span className="font-mono-code text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        {g.nearestDistanceMiles} mi
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 flex items-center gap-1.5 text-sm font-bold">
                    <Building2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    {g.granteeName}
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
                    Nearest site: {g.nearestClinic.name} ({g.nearestClinic.city}, {g.state})
                  </p>
                </div>
                <div className="broadsheet-rule mt-3 flex items-center justify-between pt-3 text-xs">
                  <span className="font-mono-code" style={{ color: 'var(--ink-muted)' }}>
                    Grant #{g.grantNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyGrantNumber(g.grantNumber)}
                    className="btn-outline inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                  >
                    {copiedGrant === g.grantNumber ? (
                      <>
                        <Check className="h-3 w-3" style={{ color: 'var(--ok)' }} /> Copied ✓
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy Grant #
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section id="fqhc-section" className="scroll-mt-20 space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono-code text-xs uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Section 1 · HRSA 340B Community Clinics
          </div>
          <h2 className="mt-1 text-xl font-bold">
            Low-Cost Community Clinics &amp; Discount Meds ({clinics.length})
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            Federally Qualified Health Centers (FQHCs) offer sliding-scale checkups, dental, and 340B prescription discounts—even if you are uninsured or have a high deductible.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRxGuide((v) => !v)}
          className="btn-outline-teal inline-flex w-fit items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
        >
          <Pill className="h-3.5 w-3.5" />
          How anyone saves on prescriptions here
          {showRxGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {showRxGuide && (
        <div className="ledger-card-elevated p-4 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
          <strong style={{ color: 'var(--ink)' }}>How 340B Prescription Savings Work (Any Income):</strong> Once you establish as an active patient at an FQHC below, prescriptions written by their clinicians can be filled at their in-house or contracted 340B pharmacies at steeply discounted federal acquisition prices—often 50%–85% below retail cash prices for insulin, inhalers, and chronic medications.
        </div>
      )}

      {clinics.length === 0 ? (
        <div className="ledger-card p-6 text-sm" style={{ color: 'var(--ink-muted)' }}>
          No 340B FQHC community clinics found within this radius. Try increasing the distance radius to 50 or 100 miles.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleClinics.map((clinic) => (
              <article key={clinic.id} className="ledger-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-code text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                      {clinic.granteeName}
                    </span>
                    {clinic.distanceMiles !== undefined && (
                      <span className="badge-neutral shrink-0 rounded-full px-2 py-0.5 font-mono-code text-[11px] tabular-nums">
                        {clinic.distanceMiles} mi
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold leading-snug">{clinic.name}</h3>
                  <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {clinic.address}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {clinic.isPatientRun && (
                      <span className="badge-patient-first rounded-full px-2 py-0.5 text-[11px] font-medium">
                        51%+ Patient-Run
                      </span>
                    )}
                    {clinic.is340b && (
                      <span className="badge-teal rounded-full px-2 py-0.5 text-[11px] font-medium">
                        Discount Meds (340B)
                      </span>
                    )}
                    <span className="badge-neutral rounded-full px-2 py-0.5 text-[11px]">{clinic.hours}</span>
                  </div>
                </div>

                <div className="broadsheet-rule mt-4 space-y-2.5 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${clinic.phone.replace(/[^\d+]/g, '')}`}
                      className="btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                    >
                      <Phone className="h-3 w-3" /> {clinic.phone}
                    </a>
                    <a
                      href={clinic.website}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                    >
                      Website <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={`https://340bopais.hrsa.gov/coveredentitysearch?grantNumber=${encodeURIComponent(clinic.grantNumber)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline-teal inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                    >
                      Check 340B Pharmacy <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    <span className="font-mono-code">Federal ID: {clinic.grantNumber}</span>
                    <button
                      type="button"
                      onClick={() => copyGrantNumber(clinic.grantNumber)}
                      className="inline-flex items-center gap-1 font-medium hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      {copiedGrant === clinic.grantNumber ? (
                        <>
                          <Check className="h-3 w-3" /> Copied ✓
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy Grant #
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {clinics.length > 6 && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="btn-outline px-4 py-2 text-xs font-semibold"
              >
                {showAll ? 'Show fewer clinics' : `Show all ${clinics.length} nearby walk-in clinics`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

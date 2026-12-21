import { useState } from 'react';
import { X, CheckCircle2, ArrowRight } from 'lucide-react';
import { BRAND } from '../config/brand';
import { submitPilotRequest } from '../lib/api';

interface ApiPilotModalProps {
  open: boolean;
  onClose: () => void;
}

const TRACKS = [
  '30-Day R&D Pilot ($3,500) — NV · CA · AZ Full Dataset',
  'Commercial REST API License ($1,500/mo) — Live MRF + 501(r)',
  'Employer / TPA Direct-Contract Feed ($5,000/mo)',
  'Research / Press / Non-Profit Verification',
];

export function ApiPilotModal({ open, onClose }: ApiPilotModalProps) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [track, setTrack] = useState(TRACKS[0]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await submitPilotRequest({ name, company, email, track, notes });
      setReceiptId(res.referenceId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setReceiptId(null);
    setError(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-pilot-modal-title"
      onClick={handleResetAndClose}
    >
      <div
        className="ledger-card w-full max-w-lg p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="badge-teal inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Commercial Data &amp; API Access · {BRAND.statesLabel}
            </span>
            <h2 id="api-pilot-modal-title" className="mt-2 text-xl font-bold">
              License {BRAND.name} API or Paid Pilot
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
              Direct access to verified NV, CA &amp; AZ hospital MRF cash rates, HRSA 340B FQHC networks, and IRS §501(r) thresholds.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="btn-outline p-1.5"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {receiptId ? (
          <div className="mt-6 rounded-xl p-5" style={{ backgroundColor: 'var(--ok-soft)', border: '1px solid var(--ok-border)' }}>
            <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--ok)' }}>
              <CheckCircle2 className="h-5 w-5" />
              Scope &amp; Pilot Request Received
            </div>
            <p className="mt-2 text-sm">
              Reference ID: <strong className="font-mono-code">{receiptId}</strong>
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
              We received your request for <strong>{track}</strong> under <strong>{email}</strong>.
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="btn-primary mt-4 px-4 py-2 text-sm"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Rivera"
                  className="input-ledger w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Company / Firm
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Southwest Benefits Group"
                  className="input-ledger w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Work Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="input-ledger w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Licensing Track
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="input-ledger w-full px-3 py-2 text-sm"
              >
                {TRACKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                Use Case / Target Metros (NV, CA, AZ)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tell us about your direct-contracting, reference-based pricing, or patient navigation workflow..."
                className="input-ledger w-full px-3 py-2 text-sm"
              />
            </div>

            {error && (
              <div className="rounded-lg px-3 py-2 text-xs font-medium" style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}>
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={handleResetAndClose} className="btn-outline px-4 py-2 text-sm">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Request Scope & Pilot'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

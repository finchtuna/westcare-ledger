import { useEffect, useState } from 'react';
import { Check, CheckCircle2, HeartHandshake } from 'lucide-react';
import { BRAND } from '../config/brand';

const TIERS = [
  {
    id: 'supporter',
    name: 'Tri-State Data Supporter',
    monthly: 1500,
    annual: 15000,
    badge: 'Community & Advocacy',
    description: 'Funds quarterly CMS MRF refresh & verified §501(r) PDF audits across Nevada, California, and Arizona.',
    features: [
      'Sponsor credit in NV · CA · AZ public coverage matrix',
      'Full REST API access for up to 50,000 requests/mo',
      'Quarterly Parquet/CSV bulk dataset exports',
      'Priority hospital MRF refresh requests',
    ],
  },
  {
    id: 'partner',
    name: 'Regional Transparency Partner',
    monthly: 5000,
    annual: 54000,
    badge: 'Most Popular · Employers & TPAs',
    highlighted: true,
    description: 'Built for self-funded employers, benefits consultants, and patient advocacy networks operating in the Southwest.',
    features: [
      'Everything in Supporter + custom metro direct-contracting scorecards',
      'Dedicated SLA REST API (unlimited NV · CA · AZ lookups)',
      'Custom 120%-of-Medicare & 340B FQHC network matching reports',
      'Co-branded patient bill-check embeds',
    ],
  },
  {
    id: 'underwriter',
    name: 'Founding Underwriter',
    monthly: 10000,
    annual: 96000,
    badge: 'Health Foundations & Unions',
    description: 'Underwrites 100% free public access for patients and families across Nevada, California, and Arizona.',
    features: [
      'Founding underwriting attribution across WestCare Ledger',
      'Full RECAP medical bankruptcy audit feeds & quarterly briefings',
      'Dedicated data engineering support for custom CPT / DRG benchmarks',
      'Direct W-9 / ACH invoicing or Stripe billing',
    ],
  },
];

export function SponsorPage() {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [selectedTier, setSelectedTier] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Sponsor Price Transparency (${BRAND.statesLabel}) | ${BRAND.name}`;
  }, []);

  return (
    <div className="space-y-6">
      <section className="ledger-card p-5 sm:p-8">
        <span className="badge-teal inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
          <HeartHandshake className="h-3.5 w-3.5" /> Keep Public Healthcare Transparency Free
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Sponsor {BRAND.name} ({BRAND.regionLabel})
        </h1>
        <p className="mt-2 max-w-2xl text-sm" style={{ color: 'var(--ink-muted)' }}>
          Patients and families never pay to look up hospital markups, free charity-care policies, or 340B clinic discounts. Commercial sponsors and foundations fund our automated federal data pipelines across NV, CA, and AZ.
        </p>

        {/* Monthly / Annual (-20%) Toggle */}
        <div className="mt-6 inline-flex items-center rounded-xl p-1" style={{ backgroundColor: 'var(--elevated)', border: '1px solid var(--hairline)' }}>
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className="rounded-lg px-4 py-2 text-xs font-semibold sm:text-sm"
            style={{
              backgroundColor: billing === 'monthly' ? 'var(--surface)' : 'transparent',
              color: billing === 'monthly' ? 'var(--ink)' : 'var(--ink-muted)',
            }}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className="rounded-lg px-4 py-2 text-xs font-semibold sm:text-sm"
            style={{
              backgroundColor: billing === 'annual' ? 'var(--surface)' : 'transparent',
              color: billing === 'annual' ? 'var(--ink)' : 'var(--ink-muted)',
            }}
          >
            Annual <span style={{ color: 'var(--ok)' }}>(-20%)</span>
          </button>
        </div>
      </section>

      {selectedTier && (
        <div
          className="ledger-card flex items-center justify-between gap-3 p-4"
          style={{ backgroundColor: 'var(--ok-soft)', borderColor: 'var(--ok-border)' }}
        >
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--ok)' }}>
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            Sponsorship checkout initiated for <strong>{selectedTier}</strong> ({billing} billing). Our team will follow up with invoice / Stripe checkout details.
          </div>
          <button type="button" onClick={() => setSelectedTier(null)} className="btn-outline px-3 py-1 text-xs">
            Dismiss
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {TIERS.map((tier) => {
          const price = billing === 'monthly' ? tier.monthly : tier.annual;
          const period = billing === 'monthly' ? '/mo' : '/yr';
          return (
            <div
              key={tier.id}
              className="ledger-card flex flex-col justify-between p-6"
              style={{
                borderColor: tier.highlighted ? 'var(--accent-border)' : 'var(--hairline)',
              }}
            >
              <div>
                <span className={tier.highlighted ? 'badge-teal rounded-full px-2.5 py-0.5 text-[11px] font-semibold' : 'badge-neutral rounded-full px-2.5 py-0.5 text-[11px] font-medium'}>
                  {tier.badge}
                </span>
                <h2 className="mt-3 text-lg font-bold">{tier.name}</h2>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-mono-code text-3xl font-extrabold tabular-nums">
                    ${price.toLocaleString()}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {period}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  {tier.description}
                </p>

                <ul className="mt-5 space-y-2.5 text-xs">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTier(`${tier.name} ($${price.toLocaleString()}${period})`)}
                className={`mt-6 w-full py-2.5 text-xs font-semibold ${tier.highlighted ? 'btn-primary' : 'btn-outline-teal'}`}
              >
                Sponsor — ${price.toLocaleString()}
                {period}
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}

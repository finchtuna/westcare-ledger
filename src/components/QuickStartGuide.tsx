import { useState } from 'react';
import { BookOpen, ListChecks, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

const ACRONYMS = [
  { term: 'FQHC', meaning: 'Federally Qualified Health Center — nonprofit community clinics funded under 42 U.S.C. §254b offering sliding-scale primary care regardless of ability to pay.' },
  { term: '340B', meaning: 'Federal drug-pricing program (42 U.S.C. §256b) allowing FQHCs and eligible safety-net sites to dispense deeply discounted outpatient prescriptions.' },
  { term: 'IRS §501(r)', meaning: 'Federal law requiring tax-exempt nonprofit hospitals to maintain written Financial Assistance Policies (FAP), cap charges at AGB, and pause collections while applications are pending.' },
  { term: 'FPL', meaning: 'Federal Poverty Level — annual HHS income guideline used to determine 100% free care (typically ≤200%–400% FPL) and sliding-scale discounts.' },
  { term: 'HCRIS', meaning: 'CMS Healthcare Cost Report Information System — official federal hospital financial filings showing billed charges, operating costs, charity care, and bad debt.' },
  { term: 'MRF / CPT', meaning: 'Hospital Machine-Readable Files (45 CFR §180) listing upfront cash prices and insurer negotiated rates by 5-digit CPT procedure code.' },
];

const SCRIPTS = [
  {
    title: 'Step 1 — Book a 340B FQHC Visit (Primary Care & Discount Meds)',
    script:
      'Hi, I am looking to establish care as a new patient at your FQHC clinic. Do you offer sliding-scale fees and 340B contract pharmacy prescription discounts for established patients?',
  },
  {
    title: 'Step 2 — Ask a Hospital for §501(r) Financial Assistance',
    script:
      'Hello, I received a hospital bill and would like to request your IRS Section 501(r) Financial Assistance Policy application and place my account on an Extraordinary Collection Action (ECA) hold while my eligibility is reviewed.',
  },
  {
    title: 'Step 3 — Request Upfront Self-Pay Cash Rate (Shoppable Imaging / Labs)',
    script:
      'Hi, I am shopping for an upcoming procedure (CPT code _____). Could you confirm your published self-pay discounted cash price from your CMS Price Transparency file and provide a Good Faith Estimate in writing?',
  },
];

export function QuickStartGuide() {
  const [showAcronyms, setShowAcronyms] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function copyScript(idx: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard restrictions in headless tests
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  }

  return (
    <div className="ledger-card p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="text-sm font-bold">New Here? Start in 30 Seconds</div>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
            Decode federal healthcare acronyms or grab copy-paste phone scripts for clinics, ER bills, and upfront cash quotes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAcronyms((v) => !v)}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Acronym Decoder
            {showAcronyms ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setShowSteps((v) => !v)}
            className="btn-outline-teal inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
          >
            <ListChecks className="h-3.5 w-3.5" />
            Show 3 Steps
            {showSteps ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {showAcronyms && (
        <div className="broadsheet-rule mt-4 grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACRONYMS.map((a) => (
            <div key={a.term} className="ledger-card-elevated p-3">
              <div className="font-mono-code text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                {a.term}
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                {a.meaning}
              </p>
            </div>
          ))}
        </div>
      )}

      {showSteps && (
        <div className="broadsheet-rule mt-4 grid grid-cols-1 gap-3 pt-4 lg:grid-cols-3">
          {SCRIPTS.map((s, idx) => (
            <div key={s.title} className="ledger-card-elevated flex flex-col justify-between p-3.5">
              <div>
                <div className="text-xs font-semibold">{s.title}</div>
                <p className="mt-2 font-mono-code text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  “{s.script}”
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyScript(idx, s.script)}
                className="btn-outline mt-3 inline-flex w-fit items-center gap-1.5 px-2.5 py-1 text-xs font-medium"
              >
                {copiedIdx === idx ? <Check className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} /> : <Copy className="h-3.5 w-3.5" />}
                {copiedIdx === idx ? 'Script Copied ✓' : 'Copy Phone Script'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

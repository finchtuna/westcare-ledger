import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sun, Moon, Plus, ExternalLink } from 'lucide-react';
import { BRAND } from '../config/brand';
import type { SummaryData } from '../types/api';
import { fetchSummary } from '../lib/api';
import { formatCompactUsd } from '../lib/format';
import { ApiPilotModal } from './ApiPilotModal';

interface LayoutProps {
  children: React.ReactNode;
  onOpenApiPilot?: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'ZIP Lookup', end: true },
  { to: '/bill-check', label: 'Bill Check' },
  { to: '/bankruptcies', label: 'Bankruptcies' },
  { to: '/states', label: 'NV · CA · AZ' },
  { to: '/methodology', label: 'Methodology' },
];

export function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('westcare-theme') : null;
    return saved === 'light' ? 'light' : 'dark';
  });
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [apiModalOpen, setApiModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('westcare-theme', theme);
  }, [theme]);

  useEffect(() => {
    fetchSummary().then(setSummary).catch(() => {});
  }, []);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Slim Suite Bar */}
      <div
        className="no-print border-b text-xs"
        style={{ backgroundColor: 'var(--canvas)', borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span>{BRAND.suiteName}:</span>
            <span className="font-semibold" style={{ color: 'var(--accent)' }}>
              · {BRAND.shortName}
            </span>
            <span className="hidden sm:inline" style={{ color: 'var(--hairline)' }}>
              |
            </span>
            <Link to="/states" className="hover:underline">
              Tri-State Scope: {BRAND.regionLabel}
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/bankruptcies" className="inline-flex items-center gap-1 hover:underline">
              Debt Audit <ExternalLink className="h-3 w-3" />
            </Link>
            <Link to="/methodology" className="inline-flex items-center gap-1 hover:underline">
              .gov Sources
            </Link>
          </div>
        </div>
      </div>

      {/* Sticky Primary Header */}
      <header
        className="no-print sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in oklch, var(--canvas) 92%, transparent)',
          borderColor: 'var(--hairline)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-3">
            {/* Brand Mark */}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex shrink-0 items-center gap-2.5 text-left"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: 'var(--accent)', color: 'oklch(0.14 0.015 178)' }}
              >
                <Plus className="h-5 w-5 stroke-[2.8]" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-bold tracking-tight sm:text-base">{BRAND.name}</div>
                <div className="hidden text-[10px] font-medium tracking-wide uppercase sm:block" style={{ color: 'var(--ink-muted)' }}>
                  {BRAND.statesLabel}
                </div>
              </div>
            </button>

            {/* Desktop Primary Nav */}
            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive ? 'font-semibold' : ''
                    }`
                  }
                  style={({ isActive }) => ({
                    backgroundColor: isActive ? 'var(--elevated)' : 'transparent',
                    color: isActive ? 'var(--ink)' : 'var(--ink-muted)',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setApiModalOpen(true)}
                className="btn-outline whitespace-nowrap px-2 py-1.5 text-[11px] font-medium sm:px-3 sm:text-xs"
              >
                API / Pilot
              </button>
              <Link
                to="/sponsor"
                className="btn-outline-teal whitespace-nowrap px-2 py-1.5 text-[11px] font-semibold sm:px-3 sm:text-xs"
              >
                Sponsor
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="btn-outline inline-flex items-center gap-1 whitespace-nowrap px-2 py-1.5 text-[11px] font-medium sm:gap-1.5 sm:px-2.5 sm:text-xs"
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Scrollable Nav */}
          <nav
            aria-label="Mobile navigation"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-2 md:hidden"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? 'var(--elevated)' : 'transparent',
                  color: isActive ? 'var(--ink)' : 'var(--ink-muted)',
                })}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      {/* Footer */}
      <footer
        className="no-print mt-12 border-t"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--hairline)' }}
      >
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="text-sm font-semibold">
                {BRAND.name} · Independent Federal Healthcare Price Transparency ({BRAND.regionLabel})
              </div>
              <div className="mt-1 font-mono-code text-xs tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                {summary
                  ? `${summary.totalClinics} 340B FQHCs · ${summary.totalHospitals} Hospitals · ${formatCompactUsd(summary.totalCharityCareUsd)} Charity Care · ${formatCompactUsd(summary.totalBadDebtUsd)} Bad Debt`
                  : 'Loading verified NV · CA · AZ federal totals...'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
              <button
                type="button"
                onClick={() => setApiModalOpen(true)}
                className="hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                License API / Paid Pilot
              </button>
              <Link to="/states" className="hover:underline" style={{ color: 'var(--ink-muted)' }}>
                Tri-State Matrix
              </Link>
              <Link to="/methodology" className="hover:underline" style={{ color: 'var(--ink-muted)' }}>
                .gov Sources
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <ApiPilotModal open={apiModalOpen} onClose={() => setApiModalOpen(false)} />
    </div>
  );
}

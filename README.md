# WestCare Ledger — Healthcare Price Transparency & 340B Clinic Navigator (NV · CA · AZ)

> **Try It Now (1 Click — No Install, No Login):** **[Open Live Web App](https://finchtuna.github.io/westcare-ledger/)**

[![Preview of WestCare Ledger](preview.png)](https://finchtuna.github.io/westcare-ledger/)

## Problem & Healthcare Context
Patients in **Nevada, California, and Arizona** routinely face 3x–8x hospital chargemaster markups, surprise ER bills, and massive price spreads for identical procedures (such as `$259` vs. `$8,950` for the same Brain MRI in Nevada) without knowing two federal safety nets already exist:
1. **HRSA 340B FQHC Community Clinics** — sliding-scale walk-in primary care and deeply discounted 340B outpatient prescriptions available regardless of income.
2. **IRS §501(r) Hospital Charity Care & CMS Price Transparency** — nonprofit and public hospitals must provide 100% free or discounted care for qualifying households (up to **400% FPL** in California under **AB 1020**, and **200%–250% FPL** in Nevada & Arizona) and publish upfront cash prices across **108 shoppable CPT procedures**.

**WestCare Ledger** focuses strictly on **Nevada, California, and Arizona** for accuracy, turning federal hospital cost reports (CMS HCRIS), 340B clinic directories, CMS cash-price files, and RECAP medical bankruptcy filings into an easy patient & employer navigator.

## Try It in 30 Seconds (No Coding Needed)
1. Click **[Open Live Web App](https://finchtuna.github.io/westcare-ledger/)** — it opens directly on **Las Vegas, NV (`89101`)** with nearby 340B clinics, hospital markups, and cash-price comparisons.
2. Switch between **Las Vegas (`89101`)**, **Reno (`89501`)**, **Los Angeles (`90012`)**, **San Francisco (`94102`)**, **Phoenix (`85004`)**, or **Tucson (`85701`)**, expand **Personalize Free-Care Cutoffs by Income**, and compare **All 108 Procedures** side by side (e.g., *Brain MRI*, *ER Visit*, *Colonoscopy*).
3. Open **Bill Check**, click **Paste Bill Text → Load Sample NV Bill → Extract Bill Details** (or paste `"UCSF Medical Center knee mri $3,200"`), and watch it calculate **2026 HHS FPL charity-care eligibility**, benchmark your billed charge against published cash prices, and generate a ready-to-send **IRS §501(r) / CA AB 1020 dispute letter**.

## Features Included
- **ZIP, City, State & Hospital Lookup (`/`):** Haversine distance search (`10 / 25 / 50 / 100 mi`), ownership filters (*Children's Hospitals*, *Non-Profit Free Care*, *Fair-Price Leaders ≤3x*, *For-Profit*), sort controls, and **For Patients** vs. **For Employers (Direct Contracts)** mode.
- **Hospital Financial Scorecards (`/hospitals/:id`):** Chargemaster markup, charity care vs. bad debt, operating margin, 120%-of-Medicare fit, page-anchored verified §501(r) PDF citations, interactive household-size income translator, copyable phone scripts, and searchable 108-CPT price table.
- **Bill Check & Dispute Letter Generator (`/bill-check`):** Zero-storage bill text/file extractor, live 2026 HHS FPL calculator (household sizes 1–8), CMS cash & insurer negotiated range benchmark, and printable/copyable leverage letter.
- **Medical Bankruptcy Audit (`/bankruptcies`):** Zero-PII RECAP Schedule E/F audit scoped to **NV, CA, and AZ** with per-state scope filtering and unnamed debt collector vs. named hospital breakdown.
- **Tri-State Coverage Matrix (`/states`) & Methodology (`/methodology`):** Side-by-side NV, CA, AZ coverage metrics with working CSV export, formulas, and deterministic SHA-256 dataset digests.
- **Warm Obsidian Dark Mode & Warm Newsprint Light Mode:** Responsive desktop & mobile layout with persistent theme selection.

[![Hospital Detail View — Renown Regional Medical Center](preview-hospital.png)](https://finchtuna.github.io/westcare-ledger/#/hospitals/hosp-290001)

## Architecture & Guardrails
All lookup, pricing, FPL, and bill-scanning logic runs through a shared TypeScript engine ([`src/lib/engine.ts`](src/lib/engine.ts)) powering both the local Express REST API and the zero-backend GitHub Pages demo, verified by **28 automated Vitest tests**:

```text
User Query (NV/CA/AZ ZIP, City, State, Hospital, or Pasted Bill Text)
        │
        ▼
  src/lib/engine.ts            ← Strict NV · CA · AZ geographic guardrails & Haversine ZCTA5 matching
        │
        ├── server/data/       ← 52 NV/CA/AZ Hospitals · 51 HRSA 340B FQHCs · 108 CMS CPT Procedures · RECAP Audit
        ├── src/lib/fpl.ts     ← 2026 HHS FPL Calculator + IRS §501(r) & California AB 1020 statutory rules
        ▼
  tests/ (28 Vitest checks)    ← Data invariants, ZIP boundaries, monotonic radius, bill scanner, & letter checks
        │
        ▼
  Express API (/api/v1/*) OR Static GitHub Pages Build (/docs)
```

Key verified guardrails:
- **Tri-State Accuracy Scope:** Queries outside Nevada, California, or Arizona (e.g., `75201` Dallas, TX or `10001` NYC) display an explicit scope notice with one-click NV/CA/AZ jump buttons rather than inaccurate guesses.
- **Pricing & Data Invariants:** Automated checks assert unique IDs/CCNs/CPTs, valid NV/CA/AZ coordinates, `insurerMin ≤ insurerMax`, `grossCharge ≥ cashPrice` across all 108 CPTs, and exact bankruptcy sum consistency.
- **Zero-Storage Bill Scanning:** Pasted bill text is parsed locally without storing patient bills or PII.

## Inspect Before & After (`/sample_data`)
- **Tri-State Summary & Dataset Digests:** [`sample_data/01_tristate_summary.json`](sample_data/01_tristate_summary.json)
- **Las Vegas (`89101`) Lookup Output:** [`sample_data/02_las_vegas_lookup_89101.json`](sample_data/02_las_vegas_lookup_89101.json)
- **Automated 28-Test Verification Log:** [`sample_data/03_verification_test_log.txt`](sample_data/03_verification_test_log.txt)

## Run Locally
```bash
git clone https://github.com/finchtuna/westcare-ledger.git
cd westcare-ledger
npm install
npm test                     # Run all 28 automated Vitest suites
npm run build && npm start   # Run full Express API + React app on http://127.0.0.1:3001
```

To rebuild the static GitHub Pages demo (`docs/`):
```bash
npm run build:pages
```

*Disclaimer: Public healthcare price-transparency & financial-assistance prototype based on federal HCRIS, HRSA 340B, CMS MRF, and RECAP datasets for Nevada, California, and Arizona. Always confirm final financial-assistance eligibility and self-pay estimates directly with the hospital's Patient Financial Services office.*

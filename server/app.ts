import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { BRAND } from '../src/config/brand';
import {
  buildSummary,
  buildStateCoverage,
  runLookup,
  scanBillText,
  haversineMiles,
  getHospitalById,
  filterHospitals,
  getBankruptciesForState,
  getProcedureCatalog,
} from '../src/lib/engine';

export { buildSummary, buildStateCoverage, runLookup, scanBillText, haversineMiles };

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/v1/health', (_req, res) => {
    res.json({ ok: true, service: BRAND.name, states: BRAND.allowedStates });
  });

  app.get('/api/v1/summary', (_req, res) => {
    res.json(buildSummary());
  });

  app.get('/api/v1/procedures/catalog', (_req, res) => {
    const procedures = getProcedureCatalog();
    res.json({
      count: procedures.length,
      procedures,
    });
  });

  app.get('/api/v1/lookup', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : BRAND.defaultQuery;
    const radius = req.query.radius ? Number(req.query.radius) : BRAND.defaultRadius;
    const ownership = typeof req.query.ownership === 'string' ? req.query.ownership : 'all';
    const erOnly = req.query.er_only !== 'false';
    const generalClinicsOnly = req.query.general_clinics_only !== 'false';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'markup_asc';
    const limit = req.query.limit ? Number(req.query.limit) : 200;

    res.json(runLookup({ q, radius, ownership, erOnly, generalClinicsOnly, sort, limit }));
  });

  app.get('/api/v1/hospitals/:entityId', (req, res) => {
    const hospital = getHospitalById(req.params.entityId);
    if (!hospital) {
      res.status(404).json({ error: 'Hospital not found in Nevada, California, or Arizona dataset.' });
      return;
    }
    res.json(hospital);
  });

  app.get('/api/v1/hospitals', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const hospitals = filterHospitals(q, state);
    res.json({
      count: hospitals.length,
      hospitals,
    });
  });

  app.get('/api/v1/states', (_req, res) => {
    res.json({
      states: buildStateCoverage(),
    });
  });

  app.get('/api/v1/bankruptcies', (req, res) => {
    const state = typeof req.query.state === 'string' ? req.query.state : undefined;
    res.json(getBankruptciesForState(state));
  });

  app.post('/api/v1/bill-scan', (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    if (!text.trim()) {
      res.status(400).json({ error: 'Please paste bill text or upload a bill file to scan.' });
      return;
    }
    res.json(scanBillText(text));
  });

  app.post('/api/v1/pilot-request', (req, res) => {
    const { name, company, email, track, notes } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'A valid work email address is required.' });
      return;
    }
    const referenceId = `WC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    res.json({
      ok: true,
      referenceId,
      receivedAt: new Date().toISOString(),
      summary: {
        name: typeof name === 'string' ? name.trim() : '',
        company: typeof company === 'string' ? company.trim() : '',
        email: email.trim(),
        track: typeof track === 'string' ? track : '30-Day R&D Pilot ($3,500)',
        notes: typeof notes === 'string' ? notes.trim() : '',
      },
    });
  });

  // Serve built frontend in production if dist/ exists
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const distDir = path.resolve(__dirname, '..', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile('index.html', { root: distDir });
    });
  }

  return app;
}

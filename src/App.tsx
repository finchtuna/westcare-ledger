import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ZipLookupPage } from './pages/ZipLookupPage';
import { HospitalDetailPage } from './pages/HospitalDetailPage';
import { BillCheckPage } from './pages/BillCheckPage';
import { BankruptciesPage } from './pages/BankruptciesPage';
import { StatesCoveragePage } from './pages/StatesCoveragePage';
import { MethodologyPage } from './pages/MethodologyPage';
import { SponsorPage } from './pages/SponsorPage';

const IS_STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === 'true';

export function App() {
  const Router = IS_STATIC_DEMO ? HashRouter : BrowserRouter;
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<ZipLookupPage />} />
          <Route path="/hospitals/:entityId" element={<HospitalDetailPage />} />
          <Route path="/bill-check" element={<BillCheckPage />} />
          <Route path="/bankruptcies" element={<BankruptciesPage />} />
          <Route path="/states" element={<StatesCoveragePage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="/sponsor" element={<SponsorPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

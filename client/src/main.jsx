import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { SubjectProvider } from './SubjectContext';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import BacktestPage from './pages/BacktestPage';
import GuidePage from './pages/GuidePage';
import UploadPage from './pages/UploadPage';

// App routes. Every page shares the Layout (top bar + subject picker).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SubjectProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="backtest" element={<BacktestPage />} />
            <Route path="guide" element={<GuidePage />} />
            <Route path="upload" element={<UploadPage />} />
            <Route path="*" element={<p>Page not found.</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SubjectProvider>
  </StrictMode>
);

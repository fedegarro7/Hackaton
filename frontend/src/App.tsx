import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TalentPage from './pages/TalentPage';
import TalentDetailPage from './pages/TalentDetailPage';
import PositionsPage from './pages/PositionsPage';
import PositionDetailPage from './pages/PositionDetailPage';
import MatchPage from './pages/MatchPage';
import AIJourneyPage from './pages/AIJourneyPage';
import { AppLayoutWithDemo } from './components/layout/AppLayout';
import ErrorBoundary from './components/shared/ErrorBoundary';
import { getToken } from './services/api';

// Single shared layout — mounts once, never unmounts on route changes.
// This is required for features like DemoPlayer that must survive navigation.
function PrivateLayout() {
  if (!getToken()) return <Navigate to="/login" replace />;
  return (
    <AppLayoutWithDemo>
      <Outlet />
    </AppLayoutWithDemo>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<PrivateLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/talent" element={<TalentPage />} />
          <Route path="/talent/:id" element={<TalentDetailPage />} />
          <Route path="/positions" element={<PositionsPage />} />
          <Route path="/positions/:id" element={<PositionDetailPage />} />
          <Route path="/positions/:id/match" element={<MatchPage />} />
          <Route path="/ai-journey" element={<AIJourneyPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </ErrorBoundary>
  );
}

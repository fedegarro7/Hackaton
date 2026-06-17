import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TalentPage from './pages/TalentPage';
import TalentDetailPage from './pages/TalentDetailPage';
import PositionsPage from './pages/PositionsPage';
import PositionDetailPage from './pages/PositionDetailPage';
import MatchPage from './pages/MatchPage';
import AIJourneyPage from './pages/AIJourneyPage';
import AppLayout from './components/layout/AppLayout';
import ErrorBoundary from './components/shared/ErrorBoundary';
import { getToken } from './services/api';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  return getToken() ? <AppLayout>{children}</AppLayout> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/talent" element={<PrivateRoute><TalentPage /></PrivateRoute>} />
        <Route path="/talent/:id" element={<PrivateRoute><TalentDetailPage /></PrivateRoute>} />
        <Route path="/positions" element={<PrivateRoute><PositionsPage /></PrivateRoute>} />
        <Route path="/positions/:id" element={<PrivateRoute><PositionDetailPage /></PrivateRoute>} />
        <Route path="/positions/:id/match" element={<PrivateRoute><MatchPage /></PrivateRoute>} />
        <Route path="/ai-journey" element={<PrivateRoute><AIJourneyPage /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </ErrorBoundary>
  );
}

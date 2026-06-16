import { Link } from 'react-router-dom';
import PageContainer from '../components/shared/PageContainer';

export default function DashboardPage() {
  return (
    <PageContainer>
      <h2 className="text-2xl font-bold text-gray-800 mb-8">Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to="/talent" data-testid="talent-card"
          className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition border border-gray-100">
          <p className="text-4xl font-bold text-blue-600 mb-2">—</p>
          <p className="text-gray-600 font-medium">Talentos disponibles</p>
          <p className="text-gray-400 text-sm mt-1">Interno + externo</p>
        </Link>
        <Link to="/positions" data-testid="positions-card"
          className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition border border-gray-100">
          <p className="text-4xl font-bold text-green-600 mb-2">—</p>
          <p className="text-gray-600 font-medium">Posiciones abiertas</p>
          <p className="text-gray-400 text-sm mt-1">Listas para matching</p>
        </Link>
        <Link to="/ai-journey" data-testid="ai-journey-card"
          className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition border border-gray-100">
          <p className="text-4xl font-bold text-purple-600 mb-2">AI</p>
          <p className="text-gray-600 font-medium">AI Journey</p>
          <p className="text-gray-400 text-sm mt-1">Evidencia del SDLC</p>
        </Link>
      </div>
    </PageContainer>
  );
}

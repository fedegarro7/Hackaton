import { Link, useNavigate } from 'react-router-dom';
import { clearToken } from '../services/api';

export default function DashboardPage() {
  const navigate = useNavigate();

  function logout() {
    clearToken();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">Talent Match</h1>
        <div className="flex items-center gap-6">
          <Link to="/talent" className="text-gray-600 hover:text-blue-600 text-sm font-medium">Talento</Link>
          <Link to="/positions" className="text-gray-600 hover:text-blue-600 text-sm font-medium">Posiciones</Link>
          <Link to="/ai-journey" className="text-purple-600 hover:text-purple-700 text-sm font-medium">AI Journey</Link>
          <button onClick={logout} className="text-red-500 hover:text-red-700 text-sm">Salir</button>
        </div>
      </nav>
      <main className="max-w-5xl mx-auto px-6 py-10">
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
      </main>
    </div>
  );
}

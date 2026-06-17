import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Briefcase, Sparkles, ArrowRight } from 'lucide-react';
import api from '../services/api';

export default function DashboardPage() {
  const [stats, setStats] = useState<{ availableTalents: number; openPositions: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ availableTalents: number; openPositions: number }>('/api/dashboard/stats')
      .then(r => setStats(r.data))
      .finally(() => setLoading(false));
  }, []);

  const available = stats?.availableTalents ?? 0;
  const openPositions = stats?.openPositions ?? 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900">Dashboard</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Resumen de talento, posiciones y evidencia de IA
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/talent"
            data-testid="talent-card"
            className="group bg-white rounded-2xl shadow-sm p-6 hover:shadow-md hover:border-violet-200 transition-all border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-violet-50 flex items-center justify-center">
                <Users size={20} className="text-violet-600" />
              </div>
              <ArrowRight size={18} className="text-gray-300 group-hover:text-violet-500 transition-colors" />
            </div>
            {loading ? (
              <div className="h-9 w-16 bg-gray-100 rounded animate-pulse mb-1" />
            ) : (
              <p className="text-3xl font-bold text-gray-900 mb-1" data-testid="stat-available-talents">{available}</p>
            )}
            <p className="text-gray-700 font-medium text-sm">Talentos disponibles</p>
            <p className="text-gray-400 text-xs mt-0.5">
              {!loading && available === 0 ? 'Cargá el primer talento' : 'Interno + externo'}
            </p>
          </Link>

          <Link
            to="/positions"
            data-testid="positions-card"
            className="group bg-white rounded-2xl shadow-sm p-6 hover:shadow-md hover:border-emerald-200 transition-all border border-gray-100"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Briefcase size={20} className="text-emerald-600" />
              </div>
              <ArrowRight size={18} className="text-gray-300 group-hover:text-emerald-500 transition-colors" />
            </div>
            {loading ? (
              <div className="h-9 w-16 bg-gray-100 rounded animate-pulse mb-1" />
            ) : (
              <p className="text-3xl font-bold text-gray-900 mb-1" data-testid="stat-open-positions">{openPositions}</p>
            )}
            <p className="text-gray-700 font-medium text-sm">Posiciones abiertas</p>
            <p className="text-gray-400 text-xs mt-0.5">
              {!loading && openPositions === 0 ? 'Creá la primera posición' : 'Listas para matching'}
            </p>
          </Link>

          <Link
            to="/ai-journey"
            data-testid="ai-journey-card"
            className="group rounded-2xl shadow-sm p-6 hover:shadow-md transition-all border border-transparent text-white"
            style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
                <Sparkles size={20} className="text-white" />
              </div>
              <ArrowRight size={18} className="text-white/60 group-hover:text-white transition-colors" />
            </div>
            <p className="text-3xl font-bold mb-1">AI</p>
            <p className="font-medium text-sm">AI Journey</p>
            <p className="text-white/70 text-xs mt-0.5">Evidencia del SDLC</p>
          </Link>
        </div>
      </div>
    </div>
  );
}

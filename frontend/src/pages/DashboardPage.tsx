import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Briefcase, Sparkles, ArrowRight, Loader2, TrendingUp, Lightbulb, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { fetchPoolInsights, type PoolInsights } from '../services/dashboard.service';

const SEVERITY_STYLES: Record<string, string> = {
  alta: 'bg-red-50 text-red-700 border-red-200',
  media: 'bg-amber-50 text-amber-700 border-amber-200',
  baja: 'bg-gray-50 text-gray-600 border-gray-200',
};

export default function DashboardPage() {
  const [stats, setStats] = useState<{ availableTalents: number; openPositions: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const [insights, setInsights] = useState<PoolInsights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');

  const handleGenerateInsights = async () => {
    setInsightsLoading(true);
    setInsightsError('');
    try {
      setInsights(await fetchPoolInsights());
    } catch {
      setInsightsError('No se pudieron generar los insights. Intentá de nuevo.');
    } finally {
      setInsightsLoading(false);
    }
  };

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

        {/* AI Pool Insights */}
        <div data-testid="pool-insights" className="mt-8 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-indigo-50 p-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}>
                <TrendingUp size={17} className="text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Insights estratégicos del pool</h3>
                <p className="text-xs text-violet-500">grok-4.3 analiza tu talento frente a la demanda actual</p>
              </div>
            </div>
            <button
              onClick={handleGenerateInsights}
              disabled={insightsLoading}
              data-demo-action="generate-insights"
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white disabled:opacity-60 transition"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              {insightsLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {insightsLoading ? 'Analizando...' : insights ? 'Regenerar' : 'Generar insights'}
            </button>
          </div>

          {insightsError && <p className="text-sm text-red-500 mt-4">{insightsError}</p>}

          {insightsLoading && !insights && (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-violet-400">
              <Loader2 size={24} className="animate-spin" />
              <p className="text-xs">grok-4.3 evaluando el pool de talento...</p>
            </div>
          )}

          {insights && (
            <div className="mt-5 space-y-5">
              {/* Summary */}
              <div className="bg-white/70 rounded-xl p-4 border border-violet-100">
                <p className="text-sm text-gray-700 leading-relaxed">{insights.summary}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Skill gaps */}
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <AlertTriangle size={14} className="text-amber-500" />
                    <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Gaps de skills</h4>
                  </div>
                  <div className="space-y-2">
                    {insights.skillGaps.length === 0 && <p className="text-xs text-gray-400">Sin gaps críticos detectados.</p>}
                    {insights.skillGaps.map((g, i) => (
                      <div key={i} className="bg-white rounded-xl p-3 border border-gray-100">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-gray-800">{g.skill}</span>
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${SEVERITY_STYLES[g.severity] ?? SEVERITY_STYLES.baja}`}>
                            {g.severity}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed">{g.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendations */}
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <Lightbulb size={14} className="text-violet-500" />
                    <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Recomendaciones</h4>
                  </div>
                  <div className="space-y-2">
                    {insights.recommendations.map((r, i) => (
                      <div key={i} className="bg-white rounded-xl p-3 border border-gray-100">
                        <p className="text-sm font-medium text-violet-700 mb-1">{r.title}</p>
                        <p className="text-xs text-gray-500 leading-relaxed">{r.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Strengths */}
              {insights.strengths.length > 0 && (
                <div className="flex items-start gap-2 flex-wrap pt-1">
                  <div className="flex items-center gap-2 mr-1">
                    <CheckCircle2 size={14} className="text-emerald-500" />
                    <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Fortalezas:</span>
                  </div>
                  {insights.strengths.map((s, i) => (
                    <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-[10px] text-violet-300 text-center pt-1">Generado por grok-4.3 vía Azure AI Foundry</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

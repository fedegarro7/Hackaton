// US10: Ejecutar match de IA para una posición
// US11: Ver score, justificación, skills faltantes y riesgos por candidato
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Sparkles, Loader2, Building2, AlertTriangle,
} from 'lucide-react';
import {
  MATCH_DATA, TALENT_DATA,
  type CandidateMatch,
} from '../data/talentDesignData';
import {
  Avatar, StatusBadge, OriginBadge, SkillChip, PositionStatusBadge,
} from '../components/talent/DesignUI';
import { fetchPosition, type PositionDetail } from '../services/position.service';

export default function MatchPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [position, setPosition] = useState<PositionDetail | null>(null);

  // Load the real position for this id so the header reflects the right role.
  useEffect(() => {
    if (!id) return;
    fetchPosition(id).then(setPosition).catch(() => setPosition(null));
  }, [id]);

  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<CandidateMatch[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(() => {
    setSearching(true);
    setMatches([]);
    setTimeout(() => {
      setMatches(MATCH_DATA);
      setSearching(false);
      setSearched(true);
    }, 2200);
  }, []);

  // Auto-start the search when arriving from the detail page (avoids a second click).
  useEffect(() => {
    if ((location.state as { autoSearch?: boolean } | null)?.autoSearch) {
      handleSearch();
      // Clear the flag so a manual refresh doesn't retrigger the search.
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, handleSearch, navigate]);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-3xl mx-auto">
        {/* Back */}
        <button
          onClick={() => navigate('/positions')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-violet-600 transition mb-6"
        >
          <ArrowLeft size={15} />
          Volver a Posiciones
        </button>

        {/* Hidden page title anchor for tests */}
        <h1 className="sr-only" data-testid="match-page-title">AI Matching</h1>

        {/* Position header card */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-6">
          <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap mb-2">
                <h2 className="text-xl font-semibold text-gray-900">{position?.title ?? 'Cargando...'}</h2>
                {position && <PositionStatusBadge status={position.status} />}
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1.5">
                  <Building2 size={13} />
                  {position ? `${position.requiredSkillsDetailed.length} skills requeridas` : ''}
                </span>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2.5">
              Skills requeridas
            </p>
            <div className="flex flex-wrap gap-2">
              {position?.requiredSkillsDetailed.map((skill) => (
                <span
                  key={skill.name}
                  className="text-sm px-3 py-1.5 rounded-full bg-violet-50 text-violet-800 font-medium border border-violet-200"
                >
                  {skill.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* AI Search button */}
        <div className="mb-7">
          <button
            onClick={handleSearch}
            disabled={searching}
            className="flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-medium text-white transition-all disabled:opacity-70 hover:opacity-90 shadow-lg shadow-violet-200"
            style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
          >
            {searching ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Analizando candidatos...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Buscar candidatos (IA)
              </>
            )}
          </button>
          {searching && (
            <p className="text-xs text-gray-400 mt-2.5 ml-1">
              Evaluando skills, seniority y disponibilidad de {TALENT_DATA.length} profesionales del pool...
            </p>
          )}
        </div>

        {/* Match results */}
        {searched && matches.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Candidatos recomendados</h2>
              <span className="text-xs text-gray-500">
                {matches.length} resultados · ordenados por score
              </span>
            </div>
            <div className="space-y-4">
              {matches.map((match, i) => (
                <CandidateMatchCard key={match.talent.id} match={match} rank={i + 1} />
              ))}
            </div>
          </div>
        )}

        {!searched && !searching && (
          <div className="text-center py-20 text-gray-400">
            <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center mx-auto mb-4">
              <Sparkles size={28} className="text-violet-300" />
            </div>
            <p className="text-sm font-medium text-gray-500">
              Presioná "Buscar candidatos (IA)" para iniciar el análisis
            </p>
            <p className="text-xs text-gray-400 mt-1">
              La IA evaluará el pool completo de talento y rankeará los mejores matches
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function CandidateMatchCard({ match, rank }: { match: CandidateMatch; rank: number }) {
  const scoreColor = match.score >= 80 ? '#16a34a' : match.score >= 55 ? '#d97706' : '#dc2626';
  const scoreBg = match.score >= 80 ? '#f0fdf4' : match.score >= 55 ? '#fffbeb' : '#fef2f2';
  const scoreBar = match.score >= 80 ? '#22c55e' : match.score >= 55 ? '#f59e0b' : '#ef4444';

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar initials={match.talent.initials} color={match.talent.color} size="lg" />
            <span
              className="absolute -top-1 -left-1 w-5 h-5 rounded-full text-white text-xs flex items-center justify-center font-bold"
              style={{ backgroundColor: '#16133a' }}
            >
              {rank}
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-gray-900">{match.talent.name}</p>
              <OriginBadge origin={match.talent.origin} />
              <StatusBadge status={match.talent.status} />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {match.talent.role} · {match.talent.seniority}
            </p>
          </div>
        </div>

        {/* Score */}
        <div className="text-right px-4 py-2 rounded-xl" style={{ backgroundColor: scoreBg }}>
          <p className="text-2xl font-bold leading-none" style={{ color: scoreColor }}>
            {match.score}
          </p>
          <p className="text-xs mt-0.5" style={{ color: scoreColor, opacity: 0.7 }}>
            / 100
          </p>
        </div>
      </div>

      {/* Score bar */}
      <div className="mb-5">
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${match.score}%`, backgroundColor: scoreBar }}
          />
        </div>
      </div>

      {/* Skills coverage */}
      <div className="mb-4">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
          Cobertura de skills
        </p>
        <div className="flex flex-wrap gap-1.5">
          {match.coveredSkills.map((s) => (
            <SkillChip key={s} skill={s} variant="covered" />
          ))}
          {match.missingSkills.map((s) => (
            <SkillChip key={s} skill={s} variant="missing" />
          ))}
          {match.coveredSkills.length === 0 && match.missingSkills.length === 0 && (
            <span className="text-xs text-gray-400">Sin evaluación disponible</span>
          )}
        </div>
      </div>

      {/* AI justification */}
      <div className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={13} className="text-violet-500" />
          <p className="text-xs font-medium text-gray-600">Análisis IA</p>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">{match.justification}</p>
      </div>

      {/* Risks */}
      {match.risks.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={13} className="text-amber-500" />
            <p className="text-xs font-medium text-amber-700">Riesgos a considerar</p>
          </div>
          <ul className="space-y-1.5">
            {match.risks.map((risk, i) => (
              <li key={i} className="text-sm text-amber-800/80 flex items-start gap-2">
                <span className="text-amber-400 mt-1.5 w-1 h-1 rounded-full bg-amber-400 flex-shrink-0" />
                {risk}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft, Sparkles, Loader2, Building2, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { type CandidateMatch, type Position, type PositionCandidate, type PositionStatus } from '../data/talentDesignData';
import {
  Avatar, StatusBadge, OriginBadge, SkillChip, PositionStatusBadge,
} from '../components/talent/DesignUI';
import { fetchPositions, fetchPositionCandidates } from '../services/position.service';
import { runMatch, selectCandidate } from '../services/match.service';
import ConfirmAssignModal from '../components/shared/ConfirmAssignModal';
import CandidatesPanel from '../components/talent/CandidatesPanel';
import { useCurrentUser } from '../hooks/useCurrentUser';

export default function MatchPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useCurrentUser();

  const [position, setPosition] = useState<Position | null>(null);
  const [loadingPosition, setLoadingPosition] = useState(true);
  const [candidates, setCandidates] = useState<PositionCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<CandidateMatch[]>([]);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [selectedMatch, setSelectedMatch] = useState<CandidateMatch | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetchPositions().then(positions => positions.find(p => p.id === id) ?? null),
      fetchPositionCandidates(id).catch(() => [] as PositionCandidate[]),
    ]).then(([pos, cands]) => {
      setPosition(pos);
      setCandidates(cands);
    }).finally(() => setLoadingPosition(false));
  }, [id]);

  const canManageCandidates = !!(
    currentUser && position && (currentUser.role === 'admin' || currentUser.id === position.projectManagerId)
  );

  const handleSearch = useCallback(async () => {
    if (!id) return;
    setSearching(true);
    setMatches([]);
    setSearched(false);
    setError('');
    try {
      const results = await runMatch(id);
      setMatches(results);
      setSearched(true);
    } catch {
      setError('Error al ejecutar el match. Verificá que el backend esté corriendo.');
    } finally {
      setSearching(false);
    }
  }, [id]);

  useEffect(() => {
    if ((location.state as { autoSearch?: boolean } | null)?.autoSearch) {
      handleSearch();
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, handleSearch, navigate]);

  const handleConfirmSelection = async () => {
    if (!selectedMatch || !id) return;
    setConflictError(null);
    try {
      const result = await selectCandidate(id, selectedMatch.talent.id);
      setSelectedMatch(null);
      setToast(`${result.talentName} fue asignado a "${result.positionTitle}"`);
      setTimeout(() => setToast(null), 4000);
      const [positions, updatedCandidates] = await Promise.all([
        fetchPositions(),
        fetchPositionCandidates(id).catch(() => [] as PositionCandidate[]),
      ]);
      const updated = positions.find(p => p.id === id) ?? null;
      setPosition(updated);
      setCandidates(updatedCandidates);
      setMatches(prev => prev.filter(m => m.talent.id !== selectedMatch.talent.id));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Error al confirmar la selección';
      setConflictError(msg);
    }
  };

  if (loadingPosition) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-violet-400" />
      </div>
    );
  }

  if (!position) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-gray-400">
        <p className="text-sm">Posición no encontrada.</p>
        <button onClick={() => navigate('/positions')} className="text-violet-600 text-sm hover:underline">
          Volver a Posiciones
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/positions')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-violet-600 transition mb-6"
        >
          <ArrowLeft size={15} />
          Volver a Posiciones
        </button>

        <h1 className="sr-only" data-testid="match-page-title">AI Matching</h1>

        <div className={`bg-white rounded-2xl p-6 border shadow-sm mb-6 ${
          position.status === 'Cubierta' ? 'border-emerald-200' : 'border-gray-100'
        }`}>
          {position.status === 'Cubierta' && (
            <div className="flex items-center gap-3 p-3 mb-5 rounded-xl bg-emerald-50 border border-emerald-200">
              <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-emerald-800">Posición cubierta</p>
                <p className="text-xs text-emerald-600 mt-0.5">
                  Esta posición ya tiene un candidato asignado. Los resultados son de solo lectura.
                </p>
              </div>
            </div>
          )}
          <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap mb-2">
                <h2 className="text-xl font-semibold text-gray-900">{position?.title ?? 'Cargando...'}</h2>
                {position && <PositionStatusBadge status={position.status} />}
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1.5">
                  <Building2 size={13} />
                  {position.requiredSkills.length} skills requeridas
                </span>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2.5">
              Skills requeridas
            </p>
            <div className="flex flex-wrap gap-2">
              {position.requiredSkills.map((skill) => (
                <span
                  key={skill}
                  className="text-sm px-3 py-1.5 rounded-full bg-violet-50 text-violet-800 font-medium border border-violet-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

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
                Analizando candidatos con IA...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Buscar candidatos (IA)
              </>
            )}
          </button>
          {searching && (
            <p className="text-xs text-gray-400 mt-2.5 ml-1 animate-pulse">
              grok-4.3 vía Azure AI Foundry está evaluando el pool de talento disponible...
            </p>
          )}
          {error && (
            <p className="text-xs text-red-500 mt-2 ml-1">{error}</p>
          )}
        </div>

        {searched && matches.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Candidatos recomendados</h2>
              <span className="text-xs text-gray-500">
                {matches.length} resultado{matches.length !== 1 ? 's' : ''} · ordenados por score IA
              </span>
            </div>
            <div className="space-y-4">
              {matches.map((match, i) => (
                <CandidateMatchCard
                  key={match.talent.id}
                  match={match}
                  rank={i + 1}
                  isCovered={position?.status === 'Cubierta'}
                  onSelect={() => setSelectedMatch(match)}
                />
              ))}
            </div>
          </div>
        )}

        {searched && matches.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-sm font-medium">No hay candidatos disponibles en el pool.</p>
            <p className="text-xs mt-1">Agregá talentos con estado "Disponible" para ejecutar el match.</p>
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

        {/* Candidates panel — always visible so PM can manage the list alongside AI results */}
        <div className="mt-8">
          <CandidatesPanel
            positionId={id ?? ''}
            positionTitle={position.title}
            positionStatus={position.status}
            assignedTalentId={position.assignedTalentId}
            candidates={candidates}
            canManage={canManageCandidates}
            onCandidatesChange={setCandidates}
            onPositionStatusChange={(newStatus: PositionStatus) =>
              setPosition(prev => prev ? { ...prev, status: newStatus } : prev)
            }
            onAssignedTalentIdChange={(talentId) =>
              setPosition(prev => prev ? { ...prev, assignedTalentId: talentId } : prev)
            }
          />
        </div>

        {selectedMatch && position && (
          <ConfirmAssignModal
            isOpen={!!selectedMatch}
            talentName={selectedMatch.talent.name}
            positionTitle={position.title}
            score={selectedMatch.score}
            onConfirm={handleConfirmSelection}
            onCancel={() => { setSelectedMatch(null); setConflictError(null); }}
          />
        )}

        {conflictError && !selectedMatch && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-red-500 text-white text-sm px-5 py-3 rounded-xl shadow-lg">
            {conflictError}
          </div>
        )}

        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-600 text-white text-sm font-medium px-5 py-3 rounded-xl shadow-lg">
            ✓ {toast}
          </div>
        )}
      </div>
    </div>
  );
}

function CandidateMatchCard({ match, rank, isCovered, onSelect }: { match: CandidateMatch; rank: number; isCovered?: boolean; onSelect: () => void }) {
  const scoreColor = match.score >= 80 ? '#16a34a' : match.score >= 55 ? '#d97706' : '#dc2626';
  const scoreBg = match.score >= 80 ? '#f0fdf4' : match.score >= 55 ? '#fffbeb' : '#fef2f2';
  const scoreBar = match.score >= 80 ? '#22c55e' : match.score >= 55 ? '#f59e0b' : '#ef4444';

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all">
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
              <Link
                to={`/talent/${match.talent.id}`}
                className="font-semibold text-gray-900 hover:text-violet-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-sm"
                aria-label={`Ver perfil de ${match.talent.name}`}
              >
                {match.talent.name}
              </Link>
              <OriginBadge origin={match.talent.origin} />
              <StatusBadge status={match.talent.status} />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {match.talent.role} · {match.talent.seniority}
            </p>
          </div>
        </div>

        <div className="text-right px-4 py-2 rounded-xl" style={{ backgroundColor: scoreBg }}>
          <p className="text-2xl font-bold leading-none" style={{ color: scoreColor }}>
            {match.score}
          </p>
          <p className="text-xs mt-0.5" style={{ color: scoreColor, opacity: 0.7 }}>
            / 100
          </p>
        </div>
      </div>

      <div className="mb-5">
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${match.score}%`, backgroundColor: scoreBar }}
          />
        </div>
      </div>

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

      <div className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={13} className="text-violet-500" />
          <p className="text-xs font-medium text-gray-600">Análisis IA</p>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">{match.justification}</p>
      </div>

      {match.risks.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 mb-4">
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

      {isCovered ? (
        <div className="mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-400 bg-gray-50 border border-gray-200 cursor-not-allowed">
          <CheckCircle2 size={15} className="text-emerald-500" />
          Posición ya cubierta
        </div>
      ) : (
        <button
          onClick={onSelect}
          className="w-full mt-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
        >
          Seleccionar candidato
        </button>
      )}
    </div>
  );
}

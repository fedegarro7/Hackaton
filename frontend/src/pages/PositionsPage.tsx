// US07: Crear posición abierta con skills requeridas
// US08: Ver todas las posiciones con filtro por estado
// US09: Actualizar o cerrar una posición
// US13: Interpretación de posición en lenguaje natural (IA)
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Building2, X, Sparkles, Loader2, ChevronDown, ChevronUp, ShieldCheck, Check, User, Users, UserCheck } from 'lucide-react';
import { type Position, type PositionStatus } from '../data/talentDesignData';
import { PositionStatusBadge } from '../components/talent/DesignUI';
import { fetchPositions, createPosition, analyzePositionDescription, checkDescriptionBias, type BiasCheck } from '../services/position.service';
import { fetchUsers, type AppUser } from '../services/api';
import { useCurrentUser } from '../hooks/useCurrentUser';

const BIAS_SCORE_COLOR = (score: number) =>
  score >= 80 ? { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: '#10b981' }
  : score >= 50 ? { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', bar: '#f59e0b' }
  : { text: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', bar: '#ef4444' };

export default function PositionsPage() {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const canCreate = user?.role === 'admin' || user?.role === 'project_manager';
  const isPm = user?.role === 'project_manager';

  const [positions, setPositions] = useState<Position[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'Todas' | PositionStatus>('Todas');
  const [filterMine, setFilterMine] = useState(false);
  const [filterManagerId, setFilterManagerId] = useState<string | undefined>(undefined);
  const [refreshTick, setRefreshTick] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [initialDesc, setInitialDesc] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  // Acción del agente: ?nueva=1 abre el form; ?desc=<texto> lo pre-completa con IA.
  useEffect(() => {
    if (searchParams.get('nueva') && canCreate) {
      setInitialDesc(searchParams.get('desc') ?? '');
      setPanelOpen(true);
    }
    if (searchParams.get('nueva')) setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Manager autocomplete
  const [managers, setManagers] = useState<AppUser[]>([]);
  const [managerSearch, setManagerSearch] = useState('');
  const [managerDropOpen, setManagerDropOpen] = useState(false);
  const managerRef = useRef<HTMLDivElement>(null);

  // Load manager list for dropdown
  useEffect(() => {
    fetchUsers()
      .then(users => setManagers(users.filter(u => u.role === 'project_manager' || u.role === 'admin')))
      .catch(() => undefined);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    if (!managerDropOpen) return;
    const handler = (e: MouseEvent) => {
      if (managerRef.current && !managerRef.current.contains(e.target as Node)) setManagerDropOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [managerDropOpen]);

  // Refetch the unfiltered total whenever the list changes so the header counter stays accurate.
  useEffect(() => {
    fetchPositions().then((all) => setTotalCount(all.length)).catch(() => undefined);
  }, [refreshTick]);

  // Refetch from the backend whenever filters change or a mutation occurred.
  useEffect(() => {
    setLoading(true);
    const params = {
      status: filterStatus !== 'Todas' ? filterStatus : undefined,
      mine: filterMine && isPm ? true : undefined,
      managerId: !filterMine && filterManagerId ? filterManagerId : undefined,
    };
    fetchPositions(params)
      .then(setPositions)
      .finally(() => setLoading(false));
  }, [filterStatus, filterMine, filterManagerId, refreshTick, isPm]);

  const statuses: ('Todas' | PositionStatus)[] = ['Todas', 'Abierta', 'En proceso', 'Cubierta'];

  const filteredManagers = managers.filter(m =>
    m.name.toLowerCase().includes(managerSearch.toLowerCase()) ||
    m.email.toLowerCase().includes(managerSearch.toLowerCase())
  );

  const selectedManager = managers.find(m => m.id === filterManagerId);

  const clearManagerFilter = () => {
    setFilterManagerId(undefined);
    setManagerSearch('');
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900" data-testid="positions-page-title">
              Posiciones
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {totalCount} posiciones registradas
            </p>
          </div>
          {canCreate && (
            <button
              onClick={() => setPanelOpen(true)}
              data-demo-action="new-position"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              <Plus size={16} />
              Nueva posición
            </button>
          )}
        </div>

        {/* Filter row */}
        <div className="flex flex-wrap gap-3 mb-5 items-center">
          {/* Status tabs */}
          <div className="flex gap-2 flex-wrap">
            {statuses.map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  filterStatus === s
                    ? 'text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
                style={filterStatus === s ? { background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' } : {}}
              >
                {s}
              </button>
            ))}
          </div>

          {/* "Ver mis posiciones" quick toggle — only for PM */}
          {isPm && (
            <button
              onClick={() => { setFilterMine(v => !v); clearManagerFilter(); }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                filterMine
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <User size={13} />
              Mis posiciones
            </button>
          )}

          {/* Manager autocomplete filter — hidden when PM has "Mis posiciones" active */}
          {!filterMine && (
            <div className="relative" ref={managerRef}>
              {selectedManager ? (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-violet-300 bg-violet-50 text-sm text-violet-800">
                  <User size={13} />
                  <span className="max-w-[140px] truncate">{selectedManager.name}</span>
                  <button onClick={clearManagerFilter} className="hover:text-red-500 transition-colors ml-1">
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <input
                  value={managerSearch}
                  onChange={e => { setManagerSearch(e.target.value); setManagerDropOpen(true); }}
                  onFocus={() => setManagerDropOpen(true)}
                  placeholder="Filtrar por manager..."
                  className="w-48 px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition"
                />
              )}
              {managerDropOpen && !selectedManager && filteredManagers.length > 0 && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-100 rounded-xl shadow-lg z-20 overflow-hidden max-h-52 overflow-y-auto">
                  <p className="px-3 pt-2 pb-1 text-[10px] font-medium text-gray-400 uppercase tracking-wide">Project Managers</p>
                  {filteredManagers.map(m => (
                    <button
                      key={m.id}
                      onClick={() => { setFilterManagerId(m.id); setManagerSearch(''); setManagerDropOpen(false); }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-violet-50 hover:text-violet-700 transition-colors"
                    >
                      <span className="font-medium">{m.name}</span>
                      <span className="text-xs text-gray-400 ml-1.5">{m.email}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 text-center py-16 text-gray-400">
              <p className="text-sm animate-pulse">Cargando posiciones...</p>
            </div>
          ) : positions.length > 0 ? (
            positions.map((pos) => (
              <PositionCard
                key={pos.id}
                position={pos}
                onClick={() => navigate(`/positions/${pos.id}`)}
              />
            ))
          ) : (
            <div className="col-span-2 text-center py-16 text-gray-400">
              <Building2 size={40} className="mx-auto mb-3 opacity-25" />
              <p className="text-sm">{totalCount === 0 ? 'No hay posiciones. ¡Creá la primera!' : 'Sin resultados para este filtro'}</p>
            </div>
          )}
        </div>
      </div>

      {panelOpen && canCreate && (
        <PositionFormPanel
          initialAiText={initialDesc}
          onClose={() => { setPanelOpen(false); setInitialDesc(''); }}
          onSuccess={() => { setRefreshTick(t => t + 1); setPanelOpen(false); setInitialDesc(''); }}
        />
      )}
    </div>
  );
}

function PositionFormPanel({ onClose, onSuccess, initialAiText }: { onClose: () => void; onSuccess: () => void; initialAiText?: string }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // AI assist state
  const [aiOpen, setAiOpen] = useState(true);
  const [aiText, setAiText] = useState(initialAiText ?? '');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);

  // Bias detection (Responsible AI)
  const [bias, setBias] = useState<BiasCheck | null>(null);
  const [biasLoading, setBiasLoading] = useState(false);

  const handleCheckBias = async () => {
    if (!description.trim()) { setError('Escribí una descripción para revisar.'); return; }
    setBiasLoading(true); setError('');
    try {
      setBias(await checkDescriptionBias(description));
    } catch {
      setError('Error al revisar sesgo. Intentá de nuevo.');
    } finally {
      setBiasLoading(false);
    }
  };

  const applyRewrite = () => {
    if (bias?.rewrite) { setDescription(bias.rewrite); setBias(null); }
  };

  const handleAnalyze = async (text = aiText) => {
    if (!text.trim()) return;
    setAnalyzing(true);
    try {
      const result = await analyzePositionDescription(text);
      if (result.title) setTitle(result.title);
      if (result.summary) setDescription(result.summary);
      if (result.skills.length) setSkills(result.skills);
      setAiApplied(true);
      setAiOpen(false);
    } catch {
      setError('Error al analizar con IA. Intentá de nuevo.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Si el agente abrió el form con una descripción, analizarla automáticamente.
  useEffect(() => {
    if (initialAiText && initialAiText.trim()) handleAnalyze(initialAiText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) { setSkills([...skills, s]); setSkillInput(''); }
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim()) { setError('Título y descripción son requeridos.'); return; }
    setSaving(true); setError('');
    try {
      await createPosition({ title, description, requiredSkills: skills });
      onSuccess();
    } catch {
      setError('Error al guardar. Verificá que el backend esté corriendo.');
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose} />
      <div data-testid="position-form" className="fixed right-0 top-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Nueva posición</h2>
            <p className="text-xs text-gray-500 mt-0.5">Definí el rol o describilo con IA</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* AI Assist section */}
          <div className="rounded-xl border border-violet-200 bg-violet-50/50 overflow-hidden">
            <button
              onClick={() => setAiOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-3 text-left"
            >
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-violet-500" />
                <span className="text-sm font-medium text-violet-800">
                  {aiApplied ? '✓ Posición analizada con IA' : 'Describir en lenguaje natural (IA)'}
                </span>
              </div>
              {aiOpen ? <ChevronUp size={14} className="text-violet-400" /> : <ChevronDown size={14} className="text-violet-400" />}
            </button>

            {aiOpen && (
              <div className="px-4 pb-4 space-y-3 border-t border-violet-100">
                <p className="text-xs text-violet-600 mt-3">
                  Describí la posición en lenguaje natural y la IA extraerá el título, skills y descripción automáticamente.
                </p>
                <textarea
                  value={aiText}
                  onChange={e => setAiText(e.target.value)}
                  rows={3}
                  placeholder='Ej: "Necesito un senior de React con experiencia en AWS para liderar el frontend de nuestra plataforma SaaS..."'
                  className="w-full px-3 py-2.5 rounded-xl border border-violet-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition resize-none"
                />
                <button
                  onClick={() => handleAnalyze()}
                  disabled={analyzing || !aiText.trim()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white disabled:opacity-60 transition"
                  style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
                >
                  {analyzing ? <><Loader2 size={13} className="animate-spin" /> Analizando...</> : <><Sparkles size={13} /> Analizar con IA</>}
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Título del rol</label>
            <input value={title} onChange={e => setTitle(e.target.value)}
              placeholder="Ej: Senior React Developer"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-gray-700">Descripción</label>
              <button
                type="button"
                onClick={handleCheckBias}
                disabled={biasLoading || !description.trim()}
                data-demo-action="bias-check"
                className="flex items-center gap-1.5 text-xs font-medium text-violet-600 hover:text-violet-800 disabled:opacity-50 transition"
                title="Revisar lenguaje inclusivo con IA"
              >
                {biasLoading ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
                {biasLoading ? 'Revisando...' : 'Revisar sesgo (IA)'}
              </button>
            </div>
            <textarea value={description} onChange={e => { setDescription(e.target.value); setBias(null); }}
              rows={4} placeholder="Describí las responsabilidades y contexto del rol..."
              data-demo-id="position-description"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition resize-none" />

            {bias && (
              <div className={`mt-3 rounded-xl border p-3.5 ${BIAS_SCORE_COLOR(bias.inclusivityScore).border} ${BIAS_SCORE_COLOR(bias.inclusivityScore).bg}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={13} className={BIAS_SCORE_COLOR(bias.inclusivityScore).text} />
                    <span className="text-xs font-semibold text-gray-700">Inclusividad</span>
                  </div>
                  <span className={`text-sm font-bold ${BIAS_SCORE_COLOR(bias.inclusivityScore).text}`}>{bias.inclusivityScore}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/70 overflow-hidden mb-3">
                  <div className="h-full rounded-full transition-all" style={{ width: `${bias.inclusivityScore}%`, backgroundColor: BIAS_SCORE_COLOR(bias.inclusivityScore).bar }} />
                </div>

                {bias.issues.length === 0 ? (
                  <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                    <Check size={12} /> No se detectó lenguaje sesgado. ¡Buen trabajo!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bias.issues.map((issue, i) => (
                      <div key={i} className="bg-white rounded-lg p-2.5 border border-gray-100">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-xs font-medium text-red-600 line-through">{issue.term}</span>
                          <span className="text-gray-300">→</span>
                          <span className="text-xs font-medium text-emerald-700">{issue.suggestion}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 border border-gray-200">{issue.type}</span>
                        </div>
                        <p className="text-[11px] text-gray-500 leading-snug">{issue.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}

                {bias.rewrite && bias.rewrite.trim() !== description.trim() && (
                  <button
                    type="button"
                    onClick={applyRewrite}
                    className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-white transition"
                    style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
                  >
                    <Sparkles size={11} /> Aplicar versión inclusiva sugerida
                  </button>
                )}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Skills requeridas</label>
            <div className="flex flex-wrap gap-1.5 mb-3 p-3 rounded-xl bg-gray-50 border border-gray-200 min-h-[52px]">
              {skills.map(s => (
                <span key={s} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-violet-50 text-violet-800 border border-violet-200">
                  {s}
                  <button onClick={() => setSkills(skills.filter(x => x !== s))} className="hover:text-red-500"><X size={11} /></button>
                </span>
              ))}
              {skills.length === 0 && <span className="text-xs text-gray-400 self-center">Sin skills agregadas</span>}
            </div>
            <div className="flex gap-2">
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addSkill()}
                placeholder="React, .NET, AWS..."
                className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition" />
              <button onClick={addSkill} className="px-3 py-2 rounded-xl text-white hover:opacity-90" style={{ backgroundColor: '#6D5AE6' }}>
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 space-y-2">
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 px-4 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 transition-all"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}>
              {saving ? 'Guardando...' : 'Guardar posición'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function PositionCard({ position, onClick }: { position: Position; onClick: () => void }) {
  return (
    <div
      className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all cursor-pointer group"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0 pr-3">
          <h3 className="font-semibold text-gray-900 text-sm group-hover:text-violet-700 transition-colors">
            {position.title}
          </h3>
          {position.managerName && (
            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
              <User size={11} />
              {position.managerName}
            </p>
          )}
        </div>
        <PositionStatusBadge status={position.status} />
      </div>

      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="text-xs bg-gray-50 text-gray-600 px-2.5 py-1 rounded-lg border border-gray-100">
          {position.seniority}
        </span>
        <span className="text-xs text-gray-400">
          {position.requiredSkills.length} skills requeridas
        </span>
        {typeof position.candidateCount === 'number' && position.candidateCount > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-violet-700 bg-violet-50 border border-violet-100 px-2 py-0.5 rounded-full">
            <Users size={10} />
            {position.candidateCount} candidato{position.candidateCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Assigned resource banner */}
      {position.status === 'Cubierta' && position.assignedTalentName && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-100">
          <UserCheck size={12} className="text-emerald-600 flex-shrink-0" />
          <span className="text-xs text-emerald-800 font-medium truncate">{position.assignedTalentName}</span>
          {position.assignedTalentRole && (
            <span className="text-xs text-emerald-600 truncate">· {position.assignedTalentRole}</span>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {position.requiredSkills.slice(0, 4).map((skill) => (
          <span
            key={skill}
            className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium"
          >
            {skill}
          </span>
        ))}
        {position.requiredSkills.length > 4 && (
          <span className="text-xs text-gray-400 self-center">+{position.requiredSkills.length - 4}</span>
        )}
      </div>
    </div>
  );
}

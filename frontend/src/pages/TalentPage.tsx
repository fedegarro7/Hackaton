// US02: Registrar talento (interno/externo)
// US06: Editar estado y datos de un talento
// US04: Filtrar pool por skill, seniority, origen, disponibilidad
// US12: Ingesta de talento desde CV/LinkedIn (IA)
// US14: Búsqueda conversacional (IA)
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Users, Search, Plus, X, ChevronDown, CheckCircle2, Sparkles, Loader2, ClipboardList, LightbulbIcon, HelpCircle, Mic, Upload } from 'lucide-react';
import {
  type TalentProfile,
  type TalentStatus,
  type Skill,
  type SkillLevel,
  type Seniority,
  type Origin,
  type ExternalSource,
} from '../data/talentDesignData';
import {
  Avatar, StatusBadge, OriginBadge, SkillChip, MultiSelectFilter, InputField,
} from '../components/talent/DesignUI';
import { fetchTalents, createTalent, updateTalent, ingestTalentFromText, ingestTalentFromFile, deleteTalent, generateInterview } from '../services/talent.service';
import { conversationalSearch } from '../services/search.service';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { CV_MAX_FILE_BYTES, CV_ACCEPTED_EXTENSIONS } from '../config/upload';

export default function TalentPage() {
  const currentUser = useCurrentUser();
  const canMutateTalent = currentUser?.role === 'admin' || currentUser?.role === 'hr';

  const [talents, setTalents] = useState<TalentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterSkills, setFilterSkills] = useState<string[]>([]);
  const [filterSeniorities, setFilterSeniorities] = useState<string[]>([]);
  const [filterOrigins, setFilterOrigins] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [editTalent, setEditTalent] = useState<TalentProfile | null>(null);

  // AI conversational search
  const [aiQuery, setAiQuery] = useState('');
  const [aiResults, setAiResults] = useState<Array<{ talent: TalentProfile; relevance: string }> | null>(null);
  const [aiSearching, setAiSearching] = useState(false);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);

  const voice = useVoiceInput(setAiQuery);
  const [searchParams, setSearchParams] = useSearchParams();

  const handleAiSearch = async (q = aiQuery) => {
    if (!q.trim()) return;
    if (voice.listening) voice.stop();
    setAiSearching(true);
    setAiResults(null);
    try {
      const results = await conversationalSearch(q);
      setAiResults(results);
      setQueryHistory(prev => [q, ...prev.filter(h => h !== q)].slice(0, 4));
    } catch {
      setAiResults([]);
    } finally {
      setAiSearching(false);
    }
  };

  // Acciones del agente: ?ai=<consulta> ejecuta la búsqueda; ?nuevo=1 abre el alta.
  useEffect(() => {
    const ai = searchParams.get('ai');
    const nuevo = searchParams.get('nuevo');
    if (ai) {
      setAiQuery(ai);
      handleAiSearch(ai);
    }
    if (nuevo) {
      setEditTalent(null);
      setPanelOpen(true);
    }
    if (ai || nuevo) setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchTalents({
      q: search || undefined,
      origin: filterOrigins.length === 1 ? filterOrigins[0] : undefined,
      status: filterStatus.length === 1 ? filterStatus[0] : undefined,
    }).then(setTalents).finally(() => setLoading(false));
  }, [search, filterOrigins, filterStatus]);

  const hasFilters = search !== '' || filterSkills.length > 0 || filterSeniorities.length > 0 || filterOrigins.length > 0 || filterStatus.length > 0;

  const clearFilters = () => {
    setSearch('');
    setFilterSkills([]);
    setFilterSeniorities([]);
    setFilterOrigins([]);
    setFilterStatus([]);
  };

  const skillOptions = ['React', 'Angular', '.NET', 'Python', 'AWS', 'SQL', 'TypeScript', 'Docker'];
  const seniorityOptions = ['Junior', 'Semi-Senior', 'Senior', 'Tech Lead'];
  const originOptions = ['Interno', 'Externo'];
  const statusOptions = ['Disponible', 'Asignado', 'Inactivo'];

  const filtered = talents.filter((t) => {
    const matchSkill = filterSkills.length === 0 || t.skills.some((s) => filterSkills.includes(s.name));
    const matchSeniority = filterSeniorities.length === 0 || filterSeniorities.includes(t.seniority);
    const matchOrigin = filterOrigins.length <= 1 || filterOrigins.includes(t.origin);
    const matchStatus = filterStatus.length === 0 || filterStatus.includes(t.status);
    return matchSkill && matchSeniority && matchOrigin && matchStatus;
  });

  const openCreate = () => { setEditTalent(null); setPanelOpen(true); };
  const closePanel = () => { setPanelOpen(false); setEditTalent(null); };

  const handlePanelSuccess = (saved: TalentProfile) => {
    if (editTalent) {
      setTalents(prev => prev.map(t => t.id === saved.id ? saved : t));
    } else {
      setTalents(prev => [saved, ...prev]);
    }
    closePanel();
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900" data-testid="talent-page-title">
              Talento
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {talents.length} profesionales registrados
            </p>
          </div>
          {canMutateTalent && (
            <button
              onClick={openCreate}
              data-demo-action="add-talent"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition-all"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              <Plus size={16} />
              Agregar talento
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o rol..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition"
            />
          </div>
          <MultiSelectFilter selected={filterSkills} onChange={setFilterSkills} options={skillOptions} placeholder="Skills" />
          <MultiSelectFilter selected={filterSeniorities} onChange={setFilterSeniorities} options={seniorityOptions} placeholder="Seniority" />
          <MultiSelectFilter selected={filterOrigins} onChange={setFilterOrigins} options={originOptions} placeholder="Origen" />
          <MultiSelectFilter selected={filterStatus} onChange={setFilterStatus} options={statusOptions} placeholder="Estado" testId="filter-status" />
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-500 hover:border-gray-300 hover:text-gray-700 bg-white transition whitespace-nowrap"
              data-testid="clear-filters"
            >
              <X size={13} />
              Limpiar
            </button>
          )}
        </div>

        {/* AI Conversational Search */}
        <div data-testid="ai-search" className="mb-6 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-indigo-50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={15} className="text-violet-500" />
            <span className="text-sm font-medium text-violet-800">Búsqueda con IA</span>
            <span className="text-xs text-violet-400 ml-1">— describí quién buscás en lenguaje natural</span>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                value={aiQuery}
                onChange={e => setAiQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAiSearch()}
                placeholder={voice.listening ? 'Escuchando... hablá ahora' : 'Ej: "senior Java disponible con experiencia en cloud" o "perfiles similares a Juan pero con más AWS"'}
                className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-violet-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition"
              />
              {voice.supported && (
                <button
                  onClick={voice.toggle}
                  title={voice.listening ? 'Detener' : 'Buscar por voz'}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors ${
                    voice.listening
                      ? 'bg-red-500 text-white animate-pulse'
                      : 'text-violet-400 hover:text-violet-600 hover:bg-violet-50'
                  }`}
                >
                  <Mic size={15} />
                </button>
              )}
            </div>
            <button
              onClick={() => handleAiSearch()}
              disabled={aiSearching || !aiQuery.trim()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-60 transition whitespace-nowrap"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              {aiSearching ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {aiSearching ? 'Buscando...' : 'Buscar'}
            </button>
          </div>
          {queryHistory.length > 0 && (
            <div className="flex gap-2 mt-2.5 flex-wrap">
              <span className="text-xs text-violet-400 self-center">Recientes:</span>
              {queryHistory.map(h => (
                <button key={h} onClick={() => { setAiQuery(h); handleAiSearch(h); }}
                  className="text-xs px-2.5 py-1 rounded-full bg-white border border-violet-200 text-violet-700 hover:bg-violet-50 transition truncate max-w-[200px]">
                  {h}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* AI Results */}
        {(aiSearching || aiResults !== null) && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-violet-500" />
                <span className="text-sm font-semibold text-gray-800">
                  {aiSearching ? 'Analizando pool de talento...' : `${aiResults?.length ?? 0} resultado${aiResults?.length !== 1 ? 's' : ''} IA`}
                </span>
              </div>
              {aiResults !== null && (
                <button onClick={() => { setAiResults(null); setAiQuery(''); }}
                  className="text-xs text-gray-400 hover:text-gray-600 transition">
                  Limpiar
                </button>
              )}
            </div>
            {aiSearching && (
              <div className="text-center py-8 text-violet-400">
                <Loader2 size={24} className="animate-spin mx-auto mb-2" />
                <p className="text-xs">grok-4.3 analizando perfiles...</p>
              </div>
            )}
            {!aiSearching && aiResults !== null && aiResults.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">No se encontraron candidatos para esa búsqueda.</p>
            )}
            {!aiSearching && aiResults && aiResults.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {aiResults.map(({ talent, relevance }) => (
                  <TalentCard
                    key={talent.id}
                    talent={talent}
                    relevance={relevance}
                  />
                ))}
              </div>
            )}
            {aiResults !== null && aiResults.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400 text-center">↓ Pool completo</p>
              </div>
            )}
          </div>
        )}

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Disponibles', value: talents.filter((t) => t.status === 'Disponible').length, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Asignados', value: talents.filter((t) => t.status === 'Asignado').length, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Inactivos', value: talents.filter((t) => t.status === 'Inactivo').length, color: 'text-gray-500', bg: 'bg-gray-50' },
          ].map((s) => (
            <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-white`}>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-3 text-center py-16 text-gray-400">
              <p className="text-sm animate-pulse">Cargando talentos...</p>
            </div>
          ) : filtered.length > 0 ? (
            filtered.map((talent) => (
              <TalentCard
                key={talent.id}
                talent={talent}
              />
            ))
          ) : (
            <div className="col-span-3 text-center py-16 text-gray-400">
              <Users size={40} className="mx-auto mb-3 opacity-25" />
              <p className="text-sm">{talents.length === 0 ? 'Aún no hay talentos. ¡Agregá el primero!' : 'No se encontraron resultados'}</p>
            </div>
          )}
        </div>
      </div>

      {panelOpen && canMutateTalent && (
        <TalentFormPanel
          initialTalent={editTalent ?? undefined}
          onClose={closePanel}
          onSuccess={handlePanelSuccess}
        />
      )}
    </div>
  );
}

/** Inline status quick-change dropdown (shown when clicking the status badge). */
export function StatusDropdown({
  current,
  onChange,
}: {
  current: TalentStatus;
  onChange: (s: TalentStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Only allow manual transition to Disponible or Inactivo
  const allowedStatuses: TalentStatus[] = ['Disponible', 'Inactivo'];

  return (
    <div className="relative" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        title="Cambiar estado"
        className="inline-flex items-center focus:outline-none rounded-full transition-all hover:ring-2 hover:ring-violet-400/40 hover:brightness-95"
      >
        <StatusBadge status={current} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1.5 bg-white rounded-xl border border-gray-100 shadow-lg z-20 overflow-hidden min-w-[130px]">
          <p className="px-3 pt-2 pb-1 text-[10px] font-medium text-gray-400 uppercase tracking-wide">
            Cambiar estado
          </p>
          {allowedStatuses.map((s) => (
            <button
              key={s}
              onClick={() => { onChange(s); setOpen(false); }}
              className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-gray-50 ${
                current === s ? 'font-semibold text-violet-700' : 'text-gray-700'
              }`}
            >
              {s === 'Disponible' && <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />}
              {s === 'Inactivo' && <span className="w-2 h-2 rounded-full bg-gray-400 flex-shrink-0" />}
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TalentCard({
  talent,
  relevance,
}: {
  talent: TalentProfile;
  relevance?: string;
}) {
  const navigate = useNavigate();
  return (
    <div
      className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all cursor-pointer group relative"
      onClick={() => navigate(`/talent/${talent.id}`)}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <Avatar initials={talent.initials} color={talent.color} />
          <div>
            <p className="font-semibold text-gray-900 text-sm group-hover:text-violet-700 transition-colors">
              {talent.name}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{talent.role}</p>
          </div>
        </div>
        <StatusBadge status={talent.status} />
      </div>

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className="text-xs text-gray-600 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
          {talent.seniority}
        </span>
        <OriginBadge origin={talent.origin} />
        {talent.source && <span className="text-xs text-gray-400">{talent.source}</span>}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {talent.skills.slice(0, 4).map((skill) => (
          <SkillChip key={skill.name} skill={skill} />
        ))}
        {talent.skills.length > 4 && (
          <span className="text-xs text-gray-400 self-center">+{talent.skills.length - 4}</span>
        )}
      </div>

      {relevance && (
        <div className="mt-3 pt-3 border-t border-violet-100 flex items-start gap-1.5">
          <Sparkles size={11} className="text-violet-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-violet-700 leading-relaxed">{relevance}</p>
        </div>
      )}
    </div>
  );
}

const CATEGORY_COLORS: Record<string, string> = {
  'Técnica': 'bg-blue-50 text-blue-700 border-blue-200',
  'Soft Skills': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Experiencia': 'bg-amber-50 text-amber-700 border-amber-200',
  'Resolución de problemas': 'bg-violet-50 text-violet-700 border-violet-200',
};

export function InterviewModal({ talent, onClose }: { talent: TalentProfile; onClose: () => void }) {
  const [loading, setLoading] = useState(true);
  const [guide, setGuide] = useState<{
    questions: Array<{ category: string; question: string; why: string }>;
    improvements: Array<{ area: string; recommendation: string }>;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    generateInterview(talent.id)
      .then(setGuide)
      .catch(() => setError('Error al generar la guía. Intentá de nuevo.'))
      .finally(() => setLoading(false));
  }, [talent.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}>
              <ClipboardList size={16} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Guía de entrevista</p>
              <p className="text-xs text-gray-500">{talent.name} · {talent.seniority} · {talent.role}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-violet-400">
              <Loader2 size={28} className="animate-spin" />
              <p className="text-sm">grok-4.3 generando guía personalizada...</p>
            </div>
          )}
          {error && (
            <p className="text-sm text-red-500 text-center py-8">{error}</p>
          )}
          {!loading && guide && (
            <div className="space-y-6">
              {/* Questions */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <HelpCircle size={15} className="text-violet-500" />
                  <h3 className="text-sm font-semibold text-gray-800">Preguntas clave</h3>
                  <span className="text-xs text-gray-400">({guide.questions.length})</span>
                </div>
                <div className="space-y-3">
                  {guide.questions.map((q, i) => (
                    <div key={i} className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                      <div className="flex items-start gap-3">
                        <span className="w-5 h-5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[q.category] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                              {q.category}
                            </span>
                          </div>
                          <p className="text-sm text-gray-800 font-medium leading-snug">{q.question}</p>
                          <p className="text-xs text-gray-400 mt-1 leading-relaxed">{q.why}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Improvements */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <LightbulbIcon size={15} className="text-amber-500" />
                  <h3 className="text-sm font-semibold text-gray-800">Áreas de mejora recomendadas</h3>
                </div>
                <div className="space-y-2.5">
                  {guide.improvements.map((imp, i) => (
                    <div key={i} className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                      <p className="text-xs font-semibold text-amber-700 mb-1">{imp.area}</p>
                      <p className="text-xs text-gray-600 leading-relaxed">{imp.recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[10px] text-gray-300 text-center pt-2">Generado por grok-4.3 vía Azure AI Foundry</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export interface TalentFormPanelProps {
  onClose: () => void;
  onSuccess: (t: TalentProfile) => void;
  onDelete?: () => void;
  initialTalent?: TalentProfile;
}

export function TalentFormPanel({ onClose, onSuccess, onDelete, initialTalent }: TalentFormPanelProps) {
  const isEdit = Boolean(initialTalent);

  const [name, setName] = useState(initialTalent?.name ?? '');
  const [email, setEmail] = useState(initialTalent?.email ?? '');
  const [role, setRole] = useState(initialTalent?.role ?? '');
  const [seniority, setSeniority] = useState<Seniority>(initialTalent?.seniority ?? 'Semi-Senior');
  const [origin, setOrigin] = useState<Origin>(initialTalent?.origin ?? 'Interno');
  const [source, setSource] = useState<ExternalSource>(initialTalent?.source ?? 'LinkedIn');
  const [skills, setSkills] = useState<Skill[]>(initialTalent?.skills ?? []);
  const [status, setStatus] = useState<TalentStatus>(
    (initialTalent?.status === 'Asignado' ? 'Asignado' : initialTalent?.status) ?? 'Disponible',
  );
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>('intermedio');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  // AI ingestion state
  const [aiOpen, setAiOpen] = useState(true);
  const [cvText, setCvText] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [ingesting, setIngesting] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const levelMap: Record<string, SkillLevel> = {
    basic: 'básico', intermediate: 'intermedio', advanced: 'avanzado', expert: 'avanzado',
  };
  const seniorityMap: Record<string, Seniority> = {
    junior: 'Junior', 'semi-senior': 'Semi-Senior', senior: 'Senior', lead: 'Tech Lead', principal: 'Tech Lead',
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0] ?? null;
    if (!file) { setCvFile(null); return; }
    if (file.size > CV_MAX_FILE_BYTES) {
      setFileError(`El archivo supera el tamaño máximo permitido de ${Math.round(CV_MAX_FILE_BYTES / (1024 * 1024))} MB.`);
      setCvFile(null);
      e.target.value = '';
      return;
    }
    setCvFile(file);
    setCvText('');
  };

  const handleIngest = async () => {
    if (!cvFile && !cvText.trim()) return;
    setIngesting(true);
    setFileError('');
    try {
      const result = cvFile
        ? await ingestTalentFromFile(cvFile)
        : await ingestTalentFromText(cvText);
      if (result.name) setName(result.name);
      if (result.email) setEmail(result.email);
      if (result.role) setRole(result.role);
      if (result.seniority) setSeniority(seniorityMap[result.seniority] ?? 'Semi-Senior');
      if (result.skills?.length) setSkills(result.skills.map(s => ({ name: s.name, level: levelMap[s.level] ?? 'intermedio' })));
      setAiApplied(true);
      setAiOpen(false);
    } catch {
      setError('Error al procesar con IA. Intentá de nuevo.');
    } finally {
      setIngesting(false);
    }
  };

  const addSkill = () => {
    const trimmed = newSkillName.trim();
    if (trimmed && !skills.find((s) => s.name === trimmed)) {
      setSkills([...skills, { name: trimmed, level: newSkillLevel }]);
      setNewSkillName('');
    }
  };

  const removeSkill = (n: string) => setSkills(skills.filter((s) => s.name !== n));

  const handleSave = async () => {
    if (!name.trim() || !email.trim() || !role.trim()) {
      setError('Nombre, email y rol son requeridos.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (isEdit && initialTalent) {
        const saved = await updateTalent(initialTalent.id, { name, email, role, seniority, origin, source, skills, status });
        onSuccess(saved);
      } else {
        const created = await createTalent({ name, email, role, seniority, origin, source, skills });
        onSuccess(created);
      }
    } catch {
      setError('Error al guardar. Verificá que el backend esté corriendo.');
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialTalent) return;
    setDeleting(true);
    setError('');
    try {
      await deleteTalent(initialTalent.id);
      onDelete?.();
    } catch {
      setError('Error al eliminar. Intentá de nuevo.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              {isEdit ? 'Editar talento' : 'Agregar talento'}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {isEdit ? `Modificando perfil de ${initialTalent?.name}` : 'Completá el perfil del profesional'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* AI CV Ingestion — only for new talent creation */}
          {!isEdit && <div className="rounded-xl border border-violet-200 bg-violet-50/50 overflow-hidden">
            <button
              onClick={() => setAiOpen(o => !o)}
              className="w-full flex items-center justify-between px-4 py-3 text-left"
            >
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-violet-500" />
                <span className="text-sm font-medium text-violet-800">
                  {aiApplied ? '✓ Perfil extraído con IA' : 'Subir o pegar CV (IA)'}
                </span>
              </div>
              {aiOpen ? <ChevronDown size={14} className="text-violet-400 rotate-180" /> : <ChevronDown size={14} className="text-violet-400" />}
            </button>
            {aiOpen && (
              <div className="px-4 pb-4 space-y-3 border-t border-violet-100">
                <p className="text-xs text-violet-600 mt-3">
                  Subí un archivo de CV (.docx o .txt, máximo {Math.round(CV_MAX_FILE_BYTES / (1024 * 1024))} MB) o pegá el texto directamente. La IA extraerá nombre, skills, seniority y más.
                </p>

                {/* File upload */}
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={CV_ACCEPTED_EXTENSIONS}
                    aria-label="Subir archivo de CV"
                    className="sr-only"
                    id="cv-file-input"
                    onChange={handleFileChange}
                  />
                  <label
                    htmlFor="cv-file-input"
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-violet-200 bg-white cursor-pointer hover:border-violet-400 hover:bg-violet-50 transition text-sm text-violet-700 font-medium w-full"
                  >
                    <Upload size={14} className="text-violet-500 shrink-0" />
                    {cvFile ? cvFile.name : 'Seleccionar archivo (.docx o .txt)'}
                  </label>
                  {fileError && (
                    <p role="alert" className="mt-1.5 text-xs text-red-600 font-medium">
                      {fileError}
                    </p>
                  )}
                  {cvFile && (
                    <button
                      type="button"
                      onClick={() => { setCvFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                      className="mt-1 text-xs text-violet-500 hover:text-violet-700 underline"
                    >
                      Quitar archivo
                    </button>
                  )}
                </div>

                {/* Divider */}
                {!cvFile && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 border-t border-violet-100" />
                    <span className="text-xs text-violet-400">o pegá el texto</span>
                    <div className="flex-1 border-t border-violet-100" />
                  </div>
                )}

                {/* Text paste */}
                {!cvFile && (
                  <textarea
                    value={cvText}
                    onChange={e => setCvText(e.target.value)}
                    rows={4}
                    aria-label="Pegar texto del CV"
                    placeholder="Pegá aquí el CV o perfil de LinkedIn..."
                    className="w-full px-3 py-2.5 rounded-xl border border-violet-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition resize-none"
                  />
                )}

                <button
                  onClick={handleIngest}
                  disabled={ingesting || (!cvFile && !cvText.trim())}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white disabled:opacity-60 transition"
                  style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
                >
                  {ingesting ? <><Loader2 size={13} className="animate-spin" /> Extrayendo...</> : <><Sparkles size={13} /> Extraer con IA</>}
                </button>
              </div>
            )}
          </div>}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre completo</label>
            <InputField value={name} onChange={setName} placeholder="Ana García" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
              <InputField type="email" value={email} onChange={setEmail} placeholder="ana@empresa.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Rol / Posición</label>
              <InputField value={role} onChange={setRole} placeholder="Frontend Developer" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Seniority</label>
              <div className="relative">
                <select
                  value={seniority}
                  onChange={(e) => setSeniority(e.target.value as Seniority)}
                  className="appearance-none w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition"
                >
                  {(['Junior', 'Semi-Senior', 'Senior', 'Tech Lead'] as Seniority[]).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Origen</label>
              <div className="flex gap-2">
                {(['Interno', 'Externo'] as Origin[]).map((o) => (
                  <button
                    key={o}
                    onClick={() => setOrigin(o)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                      origin === o
                        ? 'border-violet-500 bg-violet-50 text-violet-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-gray-50'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {origin === 'Externo' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fuente</label>
              <div className="flex gap-2">
                {(['LinkedIn', 'Referido', 'Agencia'] as ExternalSource[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSource(s)}
                    className={`flex-1 py-2 rounded-xl text-sm border transition-all ${
                      source === s
                        ? 'border-violet-500 bg-violet-50 text-violet-700 font-medium'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-gray-50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Status — edit mode only; Asignado is system-managed */}
          {isEdit && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
              {status === 'Asignado' ? (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-700">
                  <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                  Asignado — vinculado a una posición activa
                </div>
              ) : (
                <div className="flex gap-2">
                  {(['Disponible', 'Inactivo'] as TalentStatus[]).map((s) => {
                    const activeClass =
                      s === 'Disponible'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-gray-400 bg-gray-100 text-gray-600';
                    return (
                      <button
                        key={s}
                        onClick={() => setStatus(s)}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                          status === s
                            ? activeClass
                            : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-gray-50'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
            <div className="flex flex-wrap gap-1.5 mb-3 p-3 rounded-xl bg-gray-50 border border-gray-200 min-h-[52px]">
              {skills.map((skill) => (
                <span
                  key={skill.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-violet-50 text-violet-800 border border-violet-200"
                >
                  {skill.name}
                  <span className="opacity-50">· {skill.level}</span>
                  <button onClick={() => removeSkill(skill.name)} className="hover:text-red-500 transition-colors ml-0.5">
                    <X size={11} />
                  </button>
                </span>
              ))}
              {skills.length === 0 && (
                <span className="text-xs text-gray-400 self-center">Sin skills agregadas</span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                placeholder="React, .NET, AWS..."
                className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition"
              />
              <div className="relative">
                <select
                  value={newSkillLevel}
                  onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
                  className="appearance-none pl-2.5 pr-7 py-2.5 rounded-xl border border-gray-200 text-xs bg-gray-50 focus:outline-none"
                >
                  <option value="básico">Básico</option>
                  <option value="intermedio">Intermedio</option>
                  <option value="avanzado">Avanzado</option>
                </select>
                <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
              <button
                onClick={addSkill}
                className="px-3 py-2 rounded-xl text-white transition-all hover:opacity-90"
                style={{ backgroundColor: '#6D5AE6' }}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 space-y-2">
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
          {isEdit && onDelete && (
            confirmDelete ? (
              <div className="flex gap-2 items-center bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                <span className="text-xs text-red-700 flex-1">¿Confirmás la eliminación?</span>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="text-xs font-medium text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg transition disabled:opacity-60"
                >
                  {deleting ? 'Eliminando...' : 'Sí, eliminar'}
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1.5"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="w-full py-2 rounded-xl text-sm font-medium text-red-600 border border-red-200 hover:bg-red-50 transition"
              >
                Eliminar talento
              </button>
            )
          )}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              {saving ? 'Guardando...' : <><CheckCircle2 size={15} /> {isEdit ? 'Actualizar' : 'Guardar'}</>}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

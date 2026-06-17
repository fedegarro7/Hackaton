// US07: Crear posición abierta con skills requeridas
// US08: Ver todas las posiciones con filtro por estado
// US09: Actualizar o cerrar una posición
// US13: Interpretación de posición en lenguaje natural (IA)
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Building2, X, Pencil, AlertTriangle, Sparkles, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { type Position, type PositionStatus } from '../data/talentDesignData';
import { PositionStatusBadge } from '../components/talent/DesignUI';
import { fetchPositions, createPosition, updatePosition, analyzePositionDescription } from '../services/position.service';

export default function PositionsPage() {
  const navigate = useNavigate();
  const [positions, setPositions] = useState<Position[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'Todas' | PositionStatus>('Todas');
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<Position | null>(null);

  // Fetch the unfiltered total once so the header and empty-state message
  // can distinguish "no positions at all" from "none match this filter".
  useEffect(() => {
    fetchPositions().then((all) => setTotalCount(all.length)).catch(() => undefined);
  }, []);

  // Refetch from the backend whenever the status filter changes (server-side filtering).
  useEffect(() => {
    setLoading(true);
    fetchPositions(filterStatus === 'Todas' ? undefined : filterStatus)
      .then(setPositions)
      .finally(() => setLoading(false));
  }, [filterStatus]);

  const statuses: ('Todas' | PositionStatus)[] = ['Todas', 'Abierta', 'En proceso', 'Cubierta'];

  const filtered = positions;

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
          <button
            onClick={() => setPanelOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition"
            style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
          >
            <Plus size={16} />
            Nueva posición
          </button>
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filterStatus === s
                  ? 'text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
              style={
                filterStatus === s
                  ? { background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }
                  : {}
              }
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 text-center py-16 text-gray-400">
              <p className="text-sm animate-pulse">Cargando posiciones...</p>
            </div>
          ) : filtered.length > 0 ? (
            filtered.map((pos) => (
              <PositionCard
                key={pos.id}
                position={pos}
                onClick={() => navigate(`/positions/${pos.id}`)}
                onEdit={() => setEditingPosition(pos)}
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

      {panelOpen && (
        <PositionFormPanel
          onClose={() => setPanelOpen(false)}
          onSuccess={(p) => { setPositions(prev => [p, ...prev]); setTotalCount(c => c + 1); setPanelOpen(false); }}
        />
      )}
      {editingPosition && (
        <EditPositionPanel
          position={editingPosition}
          onClose={() => setEditingPosition(null)}
          onSuccess={(updated) => {
            setPositions(prev => prev.map(p => p.id === updated.id ? updated : p));
            setEditingPosition(null);
          }}
        />
      )}
    </div>
  );
}

function PositionFormPanel({ onClose, onSuccess }: { onClose: () => void; onSuccess: (p: Position) => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // AI assist state
  const [aiOpen, setAiOpen] = useState(true);
  const [aiText, setAiText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);

  const handleAnalyze = async () => {
    if (!aiText.trim()) return;
    setAnalyzing(true);
    try {
      const result = await analyzePositionDescription(aiText);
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

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) { setSkills([...skills, s]); setSkillInput(''); }
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim()) { setError('Título y descripción son requeridos.'); return; }
    setSaving(true); setError('');
    try {
      const created = await createPosition({ title, description, requiredSkills: skills });
      onSuccess(created);
    } catch {
      setError('Error al guardar. Verificá que el backend esté corriendo.');
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col">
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
                  onClick={handleAnalyze}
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
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Descripción</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)}
              rows={4} placeholder="Describí las responsabilidades y contexto del rol..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition resize-none" />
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

function PositionCard({ position, onClick, onEdit }: { position: Position; onClick: () => void; onEdit: () => void }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0 pr-3 cursor-pointer" onClick={onClick}>
          <h3 className="font-semibold text-gray-900 text-sm group-hover:text-violet-700 transition-colors">
            {position.title}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
            <Building2 size={11} />
            {position.area || 'Sin área'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <PositionStatusBadge status={position.status} />
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-violet-50 text-gray-400 hover:text-violet-600 transition"
            title="Editar posición"
          >
            <Pencil size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4 cursor-pointer" onClick={onClick}>
        <span className="text-xs bg-gray-50 text-gray-600 px-2.5 py-1 rounded-lg border border-gray-100">
          {position.seniority}
        </span>
        <span className="text-xs text-gray-400">
          {position.requiredSkills.length} skills requeridas
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 cursor-pointer" onClick={onClick}>
        {position.requiredSkills.map((skill) => (
          <span
            key={skill}
            className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between cursor-pointer" onClick={onClick}>
        <span className="text-xs text-violet-600 font-medium group-hover:underline">
          Ver detalle →
        </span>
      </div>
    </div>
  );
}

function EditPositionPanel({
  position, onClose, onSuccess,
}: {
  position: Position;
  onClose: () => void;
  onSuccess: (p: Position) => void;
}) {
  const [title, setTitle] = useState(position.title);
  const [description, setDescription] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(position.requiredSkills);
  const [status, setStatus] = useState<PositionStatus>(position.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const allStatuses: PositionStatus[] = ['Abierta', 'En proceso', 'Cubierta'];

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) { setSkills([...skills, s]); setSkillInput(''); }
  };

  const handleStatusChange = (newStatus: PositionStatus) => {
    if (newStatus === 'Cubierta') {
      setShowCloseConfirm(true);
    } else {
      setStatus(newStatus);
    }
  };

  const handleSave = async (confirmedStatus = status) => {
    if (!title.trim()) { setError('El título es requerido.'); return; }
    setSaving(true); setError('');
    try {
      const updated = await updatePosition(position.id, {
        title, description, requiredSkills: skills, status: confirmedStatus,
      });
      onSuccess(updated);
    } catch {
      setError('Error al guardar. Verificá que el backend esté corriendo.');
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Editar posición</h2>
            <p className="text-xs text-gray-500 mt-0.5">Modificá los datos o cerrá la posición</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition">
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Título del rol</label>
            <input value={title} onChange={e => setTitle(e.target.value)}
              placeholder="Ej: Senior React Developer"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Descripción</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)}
              rows={3} placeholder="Actualizá la descripción del rol..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
            <div className="flex gap-2">
              {allStatuses.map(s => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  className={`flex-1 py-2 rounded-xl text-xs font-medium border transition ${
                    status === s
                      ? 'text-white border-transparent'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                  style={status === s ? { background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' } : {}}
                >
                  {s}
                </button>
              ))}
            </div>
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
              {skills.length === 0 && <span className="text-xs text-gray-400 self-center">Sin skills</span>}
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
            <button onClick={() => handleSave()} disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 transition-all"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}>
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </div>

      {/* Modal de confirmación de cierre */}
      {showCloseConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCloseConfirm(false)} />
          <div className="relative bg-white rounded-2xl p-6 shadow-2xl max-w-sm w-full">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={20} className="text-amber-500" />
              </div>
              <h3 className="font-semibold text-gray-900 text-sm">¿Cerrar esta posición?</h3>
            </div>
            <p className="text-sm text-gray-500 mb-5">
              Marcarás la posición como <strong>Cubierta</strong>. Esta acción indica que el rol fue cubierto exitosamente.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCloseConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setStatus('Cubierta');
                  setShowCloseConfirm(false);
                  handleSave('Cubierta');
                }}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white transition"
                style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
              >
                Sí, cerrar posición
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

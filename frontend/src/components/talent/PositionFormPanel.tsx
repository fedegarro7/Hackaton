// US07/US09: Panel de formulario para crear y editar posiciones
import { useState } from 'react';
import { Plus, X, Trash2, ShieldCheck, Loader2, Sparkles, Check } from 'lucide-react';
import type { Position, PositionStatus } from '../../data/talentDesignData';
import { createPosition, updatePosition, deletePosition, checkDescriptionBias, type PositionDetail, type BiasCheck } from '../../services/position.service';

const SCORE_COLOR = (score: number) =>
  score >= 80 ? { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: '#10b981' }
  : score >= 50 ? { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', bar: '#f59e0b' }
  : { text: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', bar: '#ef4444' };

interface PositionFormPanelProps {
  /** When provided, the panel works in edit mode for this position. */
  position?: PositionDetail;
  onClose: () => void;
  onCreated?: (p: Position) => void;
  onUpdated?: (p: PositionDetail) => void;
  /** Called after the position is deleted (edit mode only). */
  onDelete?: () => void;
}

const STATUS_OPTIONS: PositionStatus[] = ['Abierta', 'En proceso', 'Cubierta'];

/**
 * Side panel to create or edit a position.
 * In edit mode it also allows changing the status.
 */
export default function PositionFormPanel({ position, onClose, onCreated, onUpdated, onDelete }: PositionFormPanelProps) {
  const isEdit = Boolean(position);
  const [title, setTitle] = useState(position?.title ?? '');
  const [description, setDescription] = useState(position?.description ?? '');
  const [status, setStatus] = useState<PositionStatus>(position?.status ?? 'Abierta');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(position?.requiredSkills ?? []);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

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
    if (bias?.rewrite) {
      setDescription(bias.rewrite);
      setBias(null);
    }
  };

  const addSkill = () => {
    // Allow adding several skills at once when separated by commas.
    const newSkills = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !skills.includes(s));
    if (newSkills.length > 0) {
      setSkills([...skills, ...new Set(newSkills)]);
      setSkillInput('');
    }
  };

  // Turn text into chips automatically as the user types a comma.
  const handleSkillInputChange = (value: string) => {
    if (value.includes(',')) {
      const parts = value.split(',');
      const completed = parts.slice(0, -1).map((s) => s.trim()).filter(Boolean);
      const fresh = [...new Set(completed)].filter((s) => !skills.includes(s));
      if (fresh.length > 0) setSkills((prev) => [...prev, ...fresh]);
      setSkillInput(parts[parts.length - 1]);
    } else {
      setSkillInput(value);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !description.trim()) { setError('Título y descripción son requeridos.'); return; }
    setSaving(true); setError('');
    try {
      if (isEdit && position) {
        const updated = await updatePosition(position.id, { title, description, requiredSkills: skills, status });
        onUpdated?.(updated);
      } else {
        const created = await createPosition({ title, description, requiredSkills: skills });
        onCreated?.(created);
      }
    } catch {
      setError('Error al guardar. Verificá que el backend esté corriendo.');
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!position) return;
    setDeleting(true); setError('');
    try {
      await deletePosition(position.id);
      onDelete?.();
    } catch {
      setError('Error al eliminar. Verificá que el backend esté corriendo.');
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{isEdit ? 'Editar posición' : 'Nueva posición'}</h2>
            <p className="text-xs text-gray-500 mt-0.5">Definí el rol y las skills requeridas</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition">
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
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-gray-700">Descripción</label>
              <button
                type="button"
                onClick={handleCheckBias}
                disabled={biasLoading || !description.trim()}
                className="flex items-center gap-1.5 text-xs font-medium text-violet-600 hover:text-violet-800 disabled:opacity-50 transition"
                title="Revisar lenguaje inclusivo con IA"
              >
                {biasLoading ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
                {biasLoading ? 'Revisando...' : 'Revisar sesgo (IA)'}
              </button>
            </div>
            <textarea value={description} onChange={e => { setDescription(e.target.value); setBias(null); }}
              rows={4} placeholder="Describí las responsabilidades y contexto del rol..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition resize-none" />

            {bias && (
              <div className={`mt-3 rounded-xl border p-3.5 ${SCORE_COLOR(bias.inclusivityScore).border} ${SCORE_COLOR(bias.inclusivityScore).bg}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={13} className={SCORE_COLOR(bias.inclusivityScore).text} />
                    <span className="text-xs font-semibold text-gray-700">Inclusividad</span>
                  </div>
                  <span className={`text-sm font-bold ${SCORE_COLOR(bias.inclusivityScore).text}`}>{bias.inclusivityScore}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/70 overflow-hidden mb-3">
                  <div className="h-full rounded-full transition-all" style={{ width: `${bias.inclusivityScore}%`, backgroundColor: SCORE_COLOR(bias.inclusivityScore).bar }} />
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

          {isEdit && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Estado</label>
              <select value={status} onChange={e => setStatus(e.target.value as PositionStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition">
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Skills requeridas</label>
            <div className="flex flex-wrap gap-1.5 mb-3 p-3 rounded-xl bg-gray-50 border border-gray-200 min-h-[52px]">
              {skills.map(s => (
                <span key={s} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-violet-50 text-violet-800 border border-violet-200">
                  {s}
                  <button onClick={() => setSkills(skills.filter(x => x !== s))} aria-label={`Quitar ${s}`} className="hover:text-red-500"><X size={11} /></button>
                </span>
              ))}
              {skills.length === 0 && <span className="text-xs text-gray-400 self-center">Sin skills agregadas</span>}
            </div>
            <div className="flex gap-2">
              <input value={skillInput} onChange={e => handleSkillInputChange(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addSkill()}
                placeholder="Escribí una skill y presioná Enter o coma"
                aria-describedby="skills-help"
                className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400 transition" />
              <button onClick={addSkill} aria-label="Agregar skills" className="px-3 py-2 rounded-xl text-white hover:opacity-90" style={{ backgroundColor: '#6D5AE6' }}>
                <Plus size={16} />
              </button>
            </div>
            <p id="skills-help" className="text-xs text-gray-400 mt-1.5">
              Agregá una por una con Enter, o varias separadas por coma. Cada skill se convierte en una etiqueta.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 space-y-2">
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
          {isEdit && onDelete && (
            <button
              onClick={handleDelete}
              disabled={deleting || saving}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 transition"
            >
              <Trash2 size={14} />
              {deleting ? 'Eliminando...' : 'Eliminar posición'}
            </button>
          )}
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 px-4 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving || deleting}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-white hover:opacity-90 disabled:opacity-60 transition-all"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}>
              {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Guardar posición'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

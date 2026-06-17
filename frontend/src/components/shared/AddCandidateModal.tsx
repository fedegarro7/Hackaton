import { useState, useEffect, useRef } from 'react';
import { X, Search, UserPlus, Loader2 } from 'lucide-react';
import { Avatar, StatusBadge, OriginBadge } from '../talent/DesignUI';
import { fetchTalents } from '../../services/talent.service';
import type { TalentProfile } from '../../data/talentDesignData';

interface AddCandidateModalProps {
  positionId: string;
  positionTitle: string;
  existingCandidateIds: string[];
  onAdd: (talent: TalentProfile) => Promise<void>;
  onClose: () => void;
}

export default function AddCandidateModal({
  positionTitle,
  existingCandidateIds,
  onAdd,
  onClose,
}: AddCandidateModalProps) {
  const [query, setQuery] = useState('');
  const [talents, setTalents] = useState<TalentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      fetchTalents({ q: query || undefined })
        .then(setTalents)
        .catch(() => setError('No se pudo cargar el pool de talentos.'))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const available = talents.filter(t => !existingCandidateIds.includes(t.id));

  const handleAdd = async (talent: TalentProfile) => {
    setAdding(talent.id);
    setError('');
    try {
      await onAdd(talent);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Error al agregar candidato';
      setError(msg);
    } finally {
      setAdding(null);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/25 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Agregar candidato"
    >
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Agregar candidato</h2>
            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{positionTitle}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            aria-label="Cerrar"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 pt-4 pb-3 flex-shrink-0">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar por nombre o rol..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full pl-8 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent"
            />
          </div>
        </div>

        {error && (
          <p className="px-6 pb-2 text-xs text-red-500">{error}</p>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <Loader2 size={20} className="animate-spin mr-2" />
              <span className="text-sm">Cargando talentos...</span>
            </div>
          ) : available.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <UserPlus size={32} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">
                {query ? 'Sin resultados para esa búsqueda' : 'Todos los talentos ya son candidatos'}
              </p>
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="text-xs text-violet-600 hover:underline mt-1"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-2">
              {available.map(talent => (
                <li
                  key={talent.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-violet-200 hover:bg-violet-50/30 transition-colors"
                >
                  <Avatar initials={talent.initials} color={talent.color} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-gray-900 truncate">{talent.name}</span>
                      <OriginBadge origin={talent.origin} />
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-xs text-gray-500 truncate">{talent.role}</span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-500">{talent.seniority}</span>
                      <StatusBadge status={talent.status} />
                    </div>
                  </div>
                  <button
                    onClick={() => handleAdd(talent)}
                    disabled={adding === talent.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-lg hover:bg-violet-100 transition disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 flex-shrink-0"
                    aria-label={`Agregar ${talent.name} como candidato`}
                  >
                    {adding === talent.id ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <UserPlus size={12} />
                    )}
                    Agregar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

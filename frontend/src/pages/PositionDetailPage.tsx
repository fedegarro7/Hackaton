import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, Sparkles, AlertCircle, Pencil } from 'lucide-react';
import { PositionStatusBadge } from '../components/talent/DesignUI';
import { fetchPosition, updatePositionStatus, fetchPositionCandidates, type PositionDetail } from '../services/position.service';
import PositionFormPanel from '../components/talent/PositionFormPanel';
import CandidatesPanel from '../components/talent/CandidatesPanel';
import { useCurrentUser } from '../hooks/useCurrentUser';
import type { PositionCandidate, PositionStatus } from '../data/talentDesignData';

export default function PositionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const isAdmin = user?.role === 'admin';
  const [position, setPosition] = useState<PositionDetail | null>(null);
  const [candidates, setCandidates] = useState<PositionCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  // Can edit/delete if admin, or if the current user is the owning PM
  const canEdit = isAdmin || (position !== null && user?.id === position.projectManagerId);
  // HR cannot change position status; only admin and PM owner can
  const canChangeStatus = isAdmin || (position !== null && user?.id === position.projectManagerId);
  // Only admin or owning PM can manage candidates
  const canManageCandidates = isAdmin || (position !== null && user?.id === position.projectManagerId);

  const handleStatusChange = async (newStatus: PositionDetail['status']) => {
    if (!position) return;
    try {
      const updated = await updatePositionStatus(position.id, newStatus);
      setPosition(prev => prev ? { ...prev, status: updated.status } : prev);
    } catch {
      // non-blocking
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([fetchPosition(id), fetchPositionCandidates(id)])
      .then(([pos, cands]) => {
        setPosition(pos);
        setCandidates(cands);
      })
      .catch(() => setError('No se pudo cargar la posición.'))
      .finally(() => setLoading(false));
  }, [id]);

  const formattedDate = position?.createdAt
    ? new Date(position.createdAt).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/positions')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-violet-600 transition mb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
        >
          <ArrowLeft size={15} />
          Volver a Posiciones
        </button>

        <h1 className="sr-only" data-testid="position-detail-title">Detalle de posición</h1>

        {loading ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-sm animate-pulse">Cargando posición...</p>
          </div>
        ) : error || !position ? (
          <div className="text-center py-16 text-gray-400">
            <AlertCircle size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">{error || 'Posición no encontrada.'}</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-6">
              <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
                <h2 className="text-xl font-semibold text-gray-900">{position.title}</h2>
              <div className="flex items-center gap-3 flex-wrap">
                {canChangeStatus
                  ? <PositionStatusDropdown current={position.status} onChange={handleStatusChange} />
                  : <PositionStatusBadge status={position.status} />}
                {canEdit && (
                  <button
                    onClick={() => setEditOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:border-violet-400 hover:text-violet-700 transition-colors"
                  >
                    <Pencil size={13} />
                    Editar
                  </button>
                )}
              </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-500 mb-5 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Building2 size={13} />
                  {position.requiredSkills.length} skills requeridas
                </span>
                {formattedDate && (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={13} />
                    Creada el {formattedDate}
                  </span>
                )}
              </div>

              {position.description && (
                <div className="mb-5">
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
                    Descripción
                  </p>
                  <p className="text-sm text-gray-700 whitespace-pre-line">{position.description}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2.5">
                  Skills requeridas
                </p>
                {position.requiredSkillsDetailed.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {position.requiredSkillsDetailed.map((skill) => (
                      <span
                        key={skill.name}
                        className="text-sm px-3 py-1.5 rounded-full bg-violet-50 text-violet-800 font-medium border border-violet-200"
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Sin skills definidas.</p>
                )}
              </div>
            </div>

            {position.status !== 'Cubierta' && (
              <button
                onClick={() => navigate(`/positions/${position.id}/match`, { state: { autoSearch: true } })}
                className="flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90 shadow-lg shadow-violet-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
              >
                <Sparkles size={16} />
                Buscar candidatos con IA
              </button>
            )}

            <div className="mt-6">
              <CandidatesPanel
                positionId={position.id}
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
          </>
        )}
      </div>

      {editOpen && canEdit && position && (
        <PositionFormPanel
          position={position}
          onClose={() => setEditOpen(false)}
          onUpdated={(updated) => { setPosition(updated); setEditOpen(false); }}
          onDelete={() => navigate('/positions')}
        />
      )}
    </div>
  );
}

function PositionStatusDropdown({
  current,
  onChange,
}: {
  current: PositionDetail['status'];
  onChange: (s: PositionDetail['status']) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  const allStatuses: PositionDetail['status'][] = ['Abierta', 'En proceso', 'Cubierta'];

  const dotColor: Record<string, string> = {
    Abierta: 'bg-violet-500',
    'En proceso': 'bg-amber-500',
    Cubierta: 'bg-emerald-500',
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        title="Cambiar estado"
        className="inline-flex items-center focus:outline-none rounded-full transition-all hover:ring-2 hover:ring-violet-400/40 hover:brightness-95"
      >
        <PositionStatusBadge status={current} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1.5 bg-white rounded-xl border border-gray-100 shadow-lg z-20 overflow-hidden min-w-[140px]">
          <p className="px-3 pt-2 pb-1 text-[10px] font-medium text-gray-400 uppercase tracking-wide">
            Cambiar estado
          </p>
          {allStatuses.map((s) => (
            <button
              key={s}
              onClick={() => { onChange(s); setOpen(false); }}
              className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-gray-50 ${
                current === s ? 'font-semibold text-violet-700' : 'text-gray-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor[s]}`} />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

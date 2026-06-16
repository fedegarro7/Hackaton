import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, Sparkles, AlertCircle, Pencil } from 'lucide-react';
import { PositionStatusBadge } from '../components/talent/DesignUI';
import PositionFormPanel from '../components/talent/PositionFormPanel';
import { fetchPosition, type PositionDetail } from '../services/position.service';

export default function PositionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [position, setPosition] = useState<PositionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchPosition(id)
      .then(setPosition)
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
                <div className="flex items-center gap-2">
                  <PositionStatusBadge status={position.status} />
                  <button
                    onClick={() => setEditOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-violet-700 border border-violet-200 hover:bg-violet-50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    <Pencil size={13} />
                    Editar
                  </button>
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

            <button
              onClick={() => navigate(`/positions/${position.id}/match`, { state: { autoSearch: true } })}
              className="flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90 shadow-lg shadow-violet-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              <Sparkles size={16} />
              Buscar candidatos con IA
            </button>
          </>
        )}
      </div>

      {editOpen && position && (
        <PositionFormPanel
          position={position}
          onClose={() => setEditOpen(false)}
          onUpdated={(p) => { setPosition(p); setEditOpen(false); }}
        />
      )}
    </div>
  );
}

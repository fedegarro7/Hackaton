// US07: Crear posición abierta con skills requeridas
// US08: Ver todas las posiciones con filtro por estado
// US09: Actualizar o cerrar una posición
// US13: Interpretación de posición en lenguaje natural (IA)
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Building2 } from 'lucide-react';
import { POSITIONS_DATA, type Position, type PositionStatus } from '../data/talentDesignData';
import { PositionStatusBadge } from '../components/talent/DesignUI';

export default function PositionsPage() {
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState<'Todas' | PositionStatus>('Todas');

  const statuses: ('Todas' | PositionStatus)[] = ['Todas', 'Abierta', 'En proceso', 'Cubierta'];

  const filtered = POSITIONS_DATA.filter(
    (p) => filterStatus === 'Todas' || p.status === filterStatus
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900" data-testid="positions-page-title">
              Posiciones
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {POSITIONS_DATA.length} posiciones registradas
            </p>
          </div>
          <button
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
          {filtered.map((pos) => (
            <PositionCard
              key={pos.id}
              position={pos}
              onClick={() => navigate(`/positions/${pos.id}/match`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function PositionCard({ position, onClick }: { position: Position; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0 pr-3">
          <h3 className="font-semibold text-gray-900 text-sm group-hover:text-violet-700 transition-colors">
            {position.title}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
            <Building2 size={11} />
            {position.area}
          </p>
        </div>
        <PositionStatusBadge status={position.status} />
      </div>

      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs bg-gray-50 text-gray-600 px-2.5 py-1 rounded-lg border border-gray-100">
          {position.seniority}
        </span>
        <span className="text-xs text-gray-400">
          {position.requiredSkills.length} skills requeridas
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {position.requiredSkills.map((skill) => (
          <span
            key={skill}
            className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between">
        <span className="text-xs text-violet-600 font-medium group-hover:underline">
          Ver detalle y match con IA →
        </span>
      </div>
    </div>
  );
}

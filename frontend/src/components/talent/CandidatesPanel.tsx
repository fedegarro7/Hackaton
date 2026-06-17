import { useState } from 'react';
import {
  UserPlus, Trash2, Sparkles, UserCheck, Loader2,
  Users, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { Avatar, StatusBadge, OriginBadge } from './DesignUI';
import AddCandidateModal from '../shared/AddCandidateModal';
import TalentPreviewPanel from '../shared/TalentPreviewPanel';
import type { PositionCandidate, TalentProfile, PositionStatus } from '../../data/talentDesignData';
import {
  addPositionCandidate,
  removePositionCandidate,
  assignPositionCandidate,
  cancelPositionAssignment,
  fetchPositionCandidates,
} from '../../services/position.service';

interface CandidatesPanelProps {
  positionId: string;
  positionTitle: string;
  positionStatus: PositionStatus;
  assignedTalentId?: string;
  candidates: PositionCandidate[];
  canManage: boolean;
  onCandidatesChange: (updated: PositionCandidate[]) => void;
  onPositionStatusChange: (newStatus: PositionStatus) => void;
  onAssignedTalentIdChange?: (talentId: string | undefined) => void;
}

const statusToFront: Record<string, PositionStatus> = {
  open: 'Abierta',
  'in-progress': 'En proceso',
  covered: 'Cubierta',
};

export default function CandidatesPanel({
  positionId,
  positionTitle,
  positionStatus,
  assignedTalentId,
  candidates,
  canManage,
  onCandidatesChange,
  onPositionStatusChange,
  onAssignedTalentIdChange,
}: CandidatesPanelProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [previewTalentId, setPreviewTalentId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [cancellingAssignment, setCancellingAssignment] = useState(false);
  const [confirmAssign, setConfirmAssign] = useState<PositionCandidate | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const isCovered = positionStatus === 'Cubierta';
  const existingIds = candidates.map(c => c.talentId);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const refreshCandidates = async () => {
    const updated = await fetchPositionCandidates(positionId);
    onCandidatesChange(updated);
  };

  const handleAdd = async (talent: TalentProfile) => {
    await addPositionCandidate(positionId, talent.id);
    await refreshCandidates();
    if (positionStatus === 'Abierta') onPositionStatusChange('En proceso');
    showToast(`${talent.name} agregado como candidato`);
  };

  const handleRemove = async (candidate: PositionCandidate) => {
    setRemovingId(candidate.talentId);
    try {
      await removePositionCandidate(positionId, candidate.talentId);
      const updated = candidates.filter(c => c.talentId !== candidate.talentId);
      onCandidatesChange(updated);
      if (updated.length === 0 && positionStatus === 'En proceso') {
        onPositionStatusChange('Abierta');
      }
      showToast(`${candidate.talent.name} quitado de la lista`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Error al quitar candidato';
      showToast(msg, 'error');
    } finally {
      setRemovingId(null);
    }
  };

  const handleAssignConfirm = async () => {
    if (!confirmAssign) return;
    const talentToAssign = confirmAssign;
    setAssigningId(talentToAssign.talentId);
    setConfirmAssign(null);
    try {
      await assignPositionCandidate(positionId, talentToAssign.talentId);
      await refreshCandidates();
      onPositionStatusChange('Cubierta');
      onAssignedTalentIdChange?.(talentToAssign.talentId);
      showToast(`${talentToAssign.talent.name} asignado a la posición`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Error al asignar candidato';
      showToast(msg, 'error');
    } finally {
      setAssigningId(null);
    }
  };

  const handleCancelAssignment = async () => {
    setConfirmCancel(false);
    setCancellingAssignment(true);
    try {
      const result = await cancelPositionAssignment(positionId);
      await refreshCandidates();
      const newStatus = statusToFront[result.newStatus] ?? 'Abierta';
      onPositionStatusChange(newStatus as PositionStatus);
      onAssignedTalentIdChange?.(undefined);
      showToast(`Asignación de ${result.talentName} cancelada`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
        ?? 'Error al cancelar asignación';
      showToast(msg, 'error');
    } finally {
      setCancellingAssignment(false);
    }
  };

  return (
    <section aria-labelledby="candidates-heading" className="bg-white rounded-2xl border border-gray-100 shadow-sm">
      {/* Section header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-violet-500" />
          <h2 id="candidates-heading" className="text-base font-semibold text-gray-900">
            Candidatos
          </h2>
          {candidates.length > 0 && (
            <span className="text-xs text-gray-400 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
              {candidates.length}
            </span>
          )}
        </div>
        {canManage && !isCovered && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-lg hover:bg-violet-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <UserPlus size={13} />
            Agregar candidato
          </button>
        )}
      </div>

      {/* Covered: show assigned talent + cancel button */}
      {isCovered && assignedTalentId && (() => {
        const assignedCandidate = candidates.find(c => c.talentId === assignedTalentId);
        return assignedCandidate ? (
          <div className="px-6 py-4 border-b border-emerald-100 bg-emerald-50/50">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-medium text-emerald-700 uppercase tracking-wide mb-0.5">
                    Recurso asignado
                  </p>
                  <button
                    onClick={() => setPreviewTalentId(assignedTalentId)}
                    className="flex items-center gap-2 hover:opacity-80 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded"
                  >
                    <Avatar
                      initials={assignedCandidate.talent.initials}
                      color={assignedCandidate.talent.color}
                      size="sm"
                    />
                    <span className="text-sm font-semibold text-gray-900 hover:text-violet-700 transition">
                      {assignedCandidate.talent.name}
                    </span>
                    <span className="text-sm text-gray-400">—</span>
                    <span className="text-sm text-gray-500">{assignedCandidate.talent.role}</span>
                  </button>
                </div>
              </div>
              {canManage && (
                <button
                  onClick={() => setConfirmCancel(true)}
                  disabled={cancellingAssignment}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {cancellingAssignment ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                  Cancelar asignación
                </button>
              )}
            </div>
          </div>
        ) : null;
      })()}

      {/* Candidates list */}
      <div className="divide-y divide-gray-50">
        {candidates.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-400">
            <Users size={28} className="mx-auto mb-3 opacity-25" />
            <p className="text-sm font-medium text-gray-500">Sin candidatos todavía</p>
            {canManage && !isCovered && (
              <p className="text-xs mt-1">
                Usá el botón{' '}
                <button
                  onClick={() => setShowAddModal(true)}
                  className="text-violet-600 hover:underline font-medium"
                >
                  Agregar candidato
                </button>{' '}
                para incorporar talentos a esta posición.
              </p>
            )}
          </div>
        ) : (
          candidates.map(candidate => {
            const isAssigned = candidate.talentId === assignedTalentId && isCovered;
            return (
              <CandidateRow
                key={candidate.talentId}
                candidate={candidate}
                isAssigned={isAssigned}
                isCovered={isCovered}
                canManage={canManage}
                removing={removingId === candidate.talentId}
                assigning={assigningId === candidate.talentId}
                onOpenPreview={() => setPreviewTalentId(candidate.talentId)}
                onRemove={() => handleRemove(candidate)}
                onAssign={() => setConfirmAssign(candidate)}
              />
            );
          })
        )}
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddCandidateModal
          positionId={positionId}
          positionTitle={positionTitle}
          existingCandidateIds={existingIds}
          onAdd={handleAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {previewTalentId && (
        <TalentPreviewPanel
          talentId={previewTalentId}
          onClose={() => setPreviewTalentId(null)}
        />
      )}

      {confirmAssign && (
        <ConfirmAssignDialog
          candidate={confirmAssign}
          positionTitle={positionTitle}
          onConfirm={handleAssignConfirm}
          onCancel={() => setConfirmAssign(null)}
        />
      )}

      {confirmCancel && (
        <ConfirmCancelDialog
          positionTitle={positionTitle}
          onConfirm={handleCancelAssignment}
          onCancel={() => setConfirmCancel(false)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 text-white text-sm font-medium px-5 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-600'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          {toast.msg}
        </div>
      )}
    </section>
  );
}

// ── CandidateRow ──────────────────────────────────────────────────────────────────────────

interface CandidateRowProps {
  candidate: PositionCandidate;
  isAssigned: boolean;
  isCovered: boolean;
  canManage: boolean;
  removing: boolean;
  assigning: boolean;
  onOpenPreview: () => void;
  onRemove: () => void;
  onAssign: () => void;
}

function CandidateRow({
  candidate,
  isAssigned,
  isCovered,
  canManage,
  removing,
  assigning,
  onOpenPreview,
  onRemove,
  onAssign,
}: CandidateRowProps) {
  const { talent } = candidate;

  return (
    <div
      className={`flex items-center gap-3 px-5 py-3.5 cursor-pointer transition-colors ${
        isAssigned ? 'bg-emerald-50/40 hover:bg-emerald-50/70' : 'hover:bg-gray-50/80'
      }`}
      onClick={onOpenPreview}
      role="button"
      tabIndex={0}
      aria-label={`Ver detalle de ${talent.name}`}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenPreview(); }
      }}
    >
      <Avatar initials={talent.initials} color={talent.color} size="sm" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-gray-900 truncate">{talent.name}</span>
          <OriginBadge origin={talent.origin} />
          {isAssigned && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
              <CheckCircle2 size={11} />
              Asignado
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          <span className="text-xs text-gray-500 truncate">{talent.role}</span>
          <span className="text-xs text-gray-300">·</span>
          <span className="text-xs text-gray-500">{talent.seniority}</span>
          <StatusBadge status={talent.status} />
        </div>
      </div>

      {/* Action buttons — always visible, stop row click propagation */}
      <div
        className="flex items-center gap-1.5 flex-shrink-0"
        onClick={e => e.stopPropagation()}
      >
        {/* Interview IA — visible always */}
        <a
          href={`/talent/${talent.id}?interview=1`}
          title="Generar guía de entrevista IA"
          aria-label={`Generar entrevista para ${talent.name}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-violet-200 bg-violet-50 text-xs font-medium text-violet-700 hover:bg-violet-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          onClick={e => e.stopPropagation()}
        >
          <Sparkles size={11} />
          Entrevista IA
        </a>

        {canManage && !isCovered && (
          <>
            <button
              onClick={e => { e.stopPropagation(); onAssign(); }}
              disabled={assigning}
              title="Asignar a la posición"
              aria-label={`Asignar ${talent.name} a la posición`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {assigning
                ? <Loader2 size={11} className="animate-spin" />
                : <UserCheck size={11} />}
              Asignar
            </button>

            <button
              onClick={e => { e.stopPropagation(); onRemove(); }}
              disabled={removing}
              title="Quitar de la lista"
              aria-label={`Quitar ${talent.name} de candidatos`}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-transparent text-gray-400 hover:text-red-500 hover:bg-red-50 hover:border-red-200 transition disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              {removing ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={13} />}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Confirm Assign Dialog ─────────────────────────────────────────────────────────────────

function ConfirmAssignDialog({
  candidate,
  positionTitle,
  onConfirm,
  onCancel,
}: {
  candidate: PositionCandidate;
  positionTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 bg-black/25 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirmar asignación"
    >
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-md w-full">
        <div className="p-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center mb-4">
            <UserCheck size={20} className="text-emerald-600" />
          </div>
          <h2 className="text-base font-semibold text-gray-900 mb-1">Confirmar asignación</h2>
          <p className="text-sm text-gray-500 mb-5">
            ¿Confirmar la asignación de <strong className="text-gray-800">{candidate.talent.name}</strong> a la
            posición <strong className="text-gray-800">{positionTitle}</strong>?
          </p>
          <div className="bg-gray-50 rounded-xl p-4 mb-5 flex items-center gap-3">
            <Avatar initials={candidate.talent.initials} color={candidate.talent.color} size="sm" />
            <div>
              <p className="text-sm font-semibold text-gray-900">{candidate.talent.name}</p>
              <p className="text-xs text-gray-500">{candidate.talent.role} · {candidate.talent.seniority}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mb-5">
            El talento pasará a <strong>Asignado</strong> y la posición quedará <strong>Cubierta</strong>.
          </p>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
            >
              Cancelar
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}
            >
              Confirmar asignación
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Confirm Cancel Dialog ─────────────────────────────────────────────────────────────────

function ConfirmCancelDialog({
  positionTitle,
  onConfirm,
  onCancel,
}: {
  positionTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 bg-black/25 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cancelar asignación"
    >
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-md w-full">
        <div className="p-6">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center mb-4">
            <AlertTriangle size={20} className="text-amber-600" />
          </div>
          <h2 className="text-base font-semibold text-gray-900 mb-1">Cancelar asignación</h2>
          <p className="text-sm text-gray-500 mb-5">
            ¿Cancelar la asignación actual de la posición{' '}
            <strong className="text-gray-800">{positionTitle}</strong>?
          </p>
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 mb-5">
            <p className="text-xs text-amber-700">
              El talento asignado volverá a estado <strong>Disponible</strong> y la posición quedará{' '}
              <strong>Abierta</strong> o <strong>En proceso</strong> según la lista de candidatos.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
            >
              Mantener asignación
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              style={{ background: 'linear-gradient(135deg, #d97706, #f59e0b)' }}
            >
              Sí, cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { X } from 'lucide-react';

interface ConfirmAssignModalProps {
  isOpen: boolean;
  talentName: string;
  positionTitle: string;
  score: number;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export const ConfirmAssignModal: React.FC<ConfirmAssignModalProps> = ({
  isOpen,
  talentName,
  positionTitle,
  score,
  onConfirm,
  onCancel,
}) => {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const scoreColor = score >= 80 ? '#16a34a' : score >= 55 ? '#d97706' : '#dc2626';
  const scoreBg = score >= 80 ? '#f0fdf4' : score >= 55 ? '#fffbeb' : '#fef2f2';

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl max-w-lg w-full">
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Confirmar selección</h2>
          <button
            onClick={onCancel}
            disabled={loading}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">¿Confirmar la siguiente asignación?</p>

          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 border border-gray-100 rounded-xl">
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Candidato</p>
                <p className="font-semibold text-gray-900 text-sm">{talentName}</p>
              </div>
              <div className="px-3 py-2 rounded-lg text-center" style={{ backgroundColor: scoreBg }}>
                <p className="text-xl font-bold leading-none" style={{ color: scoreColor }}>{score}</p>
                <p className="text-xs mt-0.5" style={{ color: scoreColor, opacity: 0.7 }}>score</p>
              </div>
            </div>

            <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl">
              <p className="text-xs text-gray-500 mb-0.5">Posición</p>
              <p className="font-semibold text-gray-900 text-sm">{positionTitle}</p>
            </div>
          </div>

          <p className="text-xs text-gray-500">
            El talento pasará a <strong>asignado</strong> y la posición a <strong>cubierta</strong>.
          </p>
        </div>

        <div className="flex gap-3 p-6 border-t border-gray-100">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 px-4 py-2 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Confirmando...
              </>
            ) : (
              'Confirmar'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmAssignModal;

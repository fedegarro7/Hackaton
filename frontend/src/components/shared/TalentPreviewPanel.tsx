import { useState, useEffect } from 'react';
import { X, Mail, Sparkles, ArrowUpRight, Loader2 } from 'lucide-react';
import { Avatar, OriginBadge, SkillChip, StatusBadge } from '../talent/DesignUI';
import { InterviewModal } from '../../pages/TalentPage';
import { fetchTalentById } from '../../services/talent.service';
import type { TalentProfile } from '../../data/talentDesignData';

interface TalentPreviewPanelProps {
  talentId: string;
  onClose: () => void;
}

export default function TalentPreviewPanel({ talentId, onClose }: TalentPreviewPanelProps) {
  const [talent, setTalent] = useState<TalentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [interviewOpen, setInterviewOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchTalentById(talentId)
      .then(setTalent)
      .catch(() => setTalent(null))
      .finally(() => setLoading(false));
  }, [talentId]);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className="fixed right-0 top-0 h-full w-full max-w-sm bg-white shadow-2xl z-50 flex flex-col border-l border-gray-100"
        role="dialog"
        aria-modal="true"
        aria-label="Detalle del candidato"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <p className="text-sm font-semibold text-gray-700">Perfil del candidato</p>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            aria-label="Cerrar"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">
              <Loader2 size={20} className="animate-spin mr-2" />
              <span className="text-sm">Cargando perfil...</span>
            </div>
          ) : !talent ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-sm">No se encontró el perfil.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Identity */}
              <div className="flex items-start gap-4">
                <Avatar initials={talent.initials} color={talent.color} size="lg" />
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-semibold text-gray-900 leading-tight">{talent.name}</h2>
                  <p className="text-sm text-gray-500 mt-0.5">{talent.role}</p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-xs text-gray-600 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                      {talent.seniority}
                    </span>
                    <OriginBadge origin={talent.origin} />
                  </div>
                  <div className="mt-2">
                    <StatusBadge status={talent.status} />
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center gap-2 py-3 border-t border-gray-100">
                <Mail size={14} className="text-gray-400 flex-shrink-0" />
                <a
                  href={`mailto:${talent.email}`}
                  className="text-sm text-violet-600 hover:underline truncate"
                >
                  {talent.email}
                </a>
              </div>

              {/* Skills */}
              <div>
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2.5">
                  Skills ({talent.skills.length})
                </p>
                {talent.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {talent.skills.map(skill => (
                      <SkillChip key={skill.name} skill={skill} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">Sin skills registradas.</p>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <button
                  onClick={() => setInterviewOpen(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white hover:opacity-90 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
                >
                  <Sparkles size={14} />
                  Generar guía de entrevista IA
                </button>
                <a
                  href={`/talent/${talentId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 border border-gray-200 hover:border-violet-300 hover:text-violet-700 transition"
                >
                  <ArrowUpRight size={14} />
                  Ver perfil completo
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {interviewOpen && talent && (
        <InterviewModal talent={talent} onClose={() => setInterviewOpen(false)} />
      )}
    </>
  );
}

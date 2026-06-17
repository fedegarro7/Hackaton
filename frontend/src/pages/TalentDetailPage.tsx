import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Mail, Sparkles, Pencil } from 'lucide-react';
import { fetchTalentById, updateTalentStatus } from '../services/talent.service';
import type { TalentProfile } from '../data/talentDesignData';
import { Avatar, OriginBadge, SkillChip, StatusBadge } from '../components/talent/DesignUI';
import { TalentFormPanel, StatusDropdown, InterviewModal } from './TalentPage';
import { useCurrentUser } from '../hooks/useCurrentUser';

export default function TalentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useCurrentUser();
  const canMutateTalent = user?.role === 'admin' || user?.role === 'hr';

  const [talent, setTalent] = useState<TalentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);

  const handleStatusChange = async (newStatus: TalentProfile['status']) => {
    if (!talent) return;
    try {
      const updated = await updateTalentStatus(talent.id, newStatus);
      setTalent(updated);
    } catch {
      // non-blocking
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchTalentById(id)
      .then(t => {
        setTalent(t);
        // Auto-open interview modal when navigating from candidates panel
        if (searchParams.get('interview') === '1') {
          setInterviewOpen(true);
        }
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24 text-gray-400">
        <p className="text-sm animate-pulse">Cargando perfil...</p>
      </div>
    );
  }

  if (error || !talent) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-24 text-gray-400 gap-4">
        <p className="text-sm">No se encontró el perfil.</p>
        <button onClick={() => navigate('/talent')} className="text-sm text-violet-600 hover:underline">
          Volver al pool de talento
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-3xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate('/talent')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition mb-6"
        >
          <ArrowLeft size={15} />
          Volver al pool
        </button>

        {/* Header card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <Avatar initials={talent.initials} color={talent.color} size="lg" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{talent.name}</h1>
                <p className="text-sm text-gray-500 mt-0.5">{talent.role}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="text-xs text-gray-600 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                    {talent.seniority}
                  </span>
                  <OriginBadge origin={talent.origin} />
                  {talent.source && (
                    <span className="text-xs text-gray-400">{talent.source}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {canMutateTalent
                ? <StatusDropdown current={talent.status} onChange={handleStatusChange} />
                : <StatusBadge status={talent.status} />
              }
              {canMutateTalent && (
                <button
                  onClick={() => setInterviewOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-white hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
                >
                  <Sparkles size={13} />
                  Guía para entrevista
                </button>
              )}
              {canMutateTalent && (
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

          <div className="flex items-center gap-2 mt-5 pt-5 border-t border-gray-100">
            <Mail size={14} className="text-gray-400" />
            <a href={`mailto:${talent.email}`} className="text-sm text-violet-600 hover:underline">
              {talent.email}
            </a>
          </div>
        </div>

        {/* Skills */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={14} className="text-violet-500" />
            <h2 className="text-sm font-semibold text-gray-800">Skills</h2>
            <span className="text-xs text-gray-400">({talent.skills.length})</span>
          </div>
          {talent.skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {talent.skills.map((skill) => (
                <SkillChip key={skill.name} skill={skill} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Sin skills registradas.</p>
          )}
        </div>

      </div>

      {editOpen && canMutateTalent && (
        <TalentFormPanel
          initialTalent={talent}
          onClose={() => setEditOpen(false)}
          onSuccess={(saved) => { setTalent(saved); setEditOpen(false); }}
          onDelete={() => navigate('/talent')}
        />
      )}

      {interviewOpen && (
        <InterviewModal talent={talent} onClose={() => setInterviewOpen(false)} />
      )}
    </div>
  );
}

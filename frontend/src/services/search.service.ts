import api from './api';
import type { TalentProfile, Seniority, TalentStatus } from '../data/talentDesignData';

interface BackendTalent {
  id: string; name: string; email: string;
  origin: 'internal' | 'external'; role?: string;
  seniority?: string; skills: { name: string; level: string }[];
  status: string;
}

const COLORS = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#0891b2', '#db2777', '#ea580c'];
const seniorityMap: Record<string, Seniority> = {
  junior: 'Junior', 'semi-senior': 'Semi-Senior', senior: 'Senior', lead: 'Tech Lead', principal: 'Tech Lead',
};
const statusMap: Record<string, TalentStatus> = {
  available: 'Disponible', assigned: 'Asignado', inactive: 'Disponible',
};

function toFront(t: BackendTalent): TalentProfile {
  const words = t.name.trim().split(' ');
  return {
    id: t.id, name: t.name, email: t.email,
    initials: (words[0][0] + (words[1]?.[0] ?? '')).toUpperCase(),
    color: COLORS[t.name.charCodeAt(0) % COLORS.length],
    origin: t.origin === 'internal' ? 'Interno' : 'Externo',
    role: t.role ?? 'Developer',
    seniority: seniorityMap[t.seniority ?? ''] ?? 'Senior',
    status: statusMap[t.status] ?? 'Disponible',
    skills: t.skills.map(s => ({ name: s.name, level: 'intermedio' as const })),
  };
}

export async function conversationalSearch(
  query: string
): Promise<Array<{ talent: TalentProfile; relevance: string }>> {
  const { data } = await api.post<{ results: Array<{ talent: BackendTalent; relevance: string }> }>(
    '/api/search/conversational', { query }
  );
  return (data.results ?? []).map(r => ({ talent: toFront(r.talent), relevance: r.relevance }));
}

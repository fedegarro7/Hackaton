import api from './api';
import type { CandidateMatch, TalentProfile, Seniority, TalentStatus } from '../data/talentDesignData';

interface BackendSkill { name: string; level: string; }
interface BackendCandidate {
  id: string; name: string; email: string;
  origin: 'internal' | 'external'; role?: string;
  seniority?: string; skills: BackendSkill[];
  status: string;
}
interface BackendMatch {
  candidate: BackendCandidate;
  matchScore: number;
  coveredSkills: BackendSkill[];
  missingSkills: BackendSkill[];
  aiJustification: string;
  risks: string[];
}

const COLORS = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#0891b2', '#db2777', '#ea580c'];

const seniorityMap: Record<string, Seniority> = {
  junior: 'Junior', 'semi-senior': 'Semi-Senior',
  senior: 'Senior', lead: 'Tech Lead', principal: 'Tech Lead',
};
const statusMap: Record<string, TalentStatus> = {
  available: 'Disponible', assigned: 'Asignado', inactive: 'Disponible',
};

function toFrontTalent(c: BackendCandidate): TalentProfile {
  const words = c.name.trim().split(' ');
  const initials = (words[0][0] + (words[1]?.[0] ?? '')).toUpperCase();
  const color = COLORS[c.name.charCodeAt(0) % COLORS.length];
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    initials,
    color,
    origin: c.origin === 'internal' ? 'Interno' : 'Externo',
    role: c.role ?? 'Developer',
    seniority: seniorityMap[c.seniority ?? ''] ?? 'Senior',
    status: statusMap[c.status] ?? 'Disponible',
    skills: c.skills.map(s => ({ name: s.name, level: 'intermedio' as const })),
  };
}

function toFrontMatch(m: BackendMatch): CandidateMatch {
  return {
    talent: toFrontTalent(m.candidate),
    score: m.matchScore,
    coveredSkills: m.coveredSkills.map(s => s.name),
    missingSkills: m.missingSkills.map(s => s.name),
    justification: m.aiJustification,
    risks: m.risks,
  };
}

export async function runMatch(positionId: string): Promise<CandidateMatch[]> {
  const { data } = await api.post<{ data: BackendMatch[]; total: number }>(`/api/matches/${positionId}`);
  return data.data.map(toFrontMatch);
}

export async function selectCandidate(
  positionId: string,
  talentId: string
): Promise<{ talentName: string; positionTitle: string }> {
  const { data } = await api.post<{ success: boolean; talentName: string; positionTitle: string }>(
    `/api/matches/${positionId}/select/${talentId}`
  );
  return data;
}

import api from './api';
import type { TalentProfile, TalentStatus, Seniority, Origin, ExternalSource, SkillLevel } from '../data/talentDesignData';

interface BackendTalent {
  id: string; name: string; email: string;
  origin: 'internal' | 'external';
  role?: string; seniority?: string; source?: string;
  skills: { name: string; level: string }[];
  status: 'available' | 'assigned' | 'inactive';
  createdAt: string;
}

const COLORS = ['#6D5AE6','#8B73FF','#22C55E','#3B82F6','#F59E0B','#EF4444','#06B6D4','#EC4899'];
const colorFor = (id: string) => COLORS[id.charCodeAt(0) % COLORS.length];

const seniorityToFront: Record<string, Seniority> = {
  junior: 'Junior', 'semi-senior': 'Semi-Senior', senior: 'Senior', lead: 'Tech Lead', principal: 'Tech Lead',
};
const seniorityToBack: Record<Seniority, string> = {
  Junior: 'junior', 'Semi-Senior': 'semi-senior', Senior: 'senior', 'Tech Lead': 'lead',
};
const levelToFront: Record<string, SkillLevel> = {
  basic: 'básico', intermediate: 'intermedio', advanced: 'avanzado', expert: 'avanzado',
};
const levelToBack: Record<SkillLevel, string> = {
  básico: 'basic', intermedio: 'intermediate', avanzado: 'advanced',
};
const statusToBack: Record<TalentStatus, string> = {
  Disponible: 'available', Asignado: 'assigned', Inactivo: 'inactive',
};

function toFront(t: BackendTalent): TalentProfile {
  const names = t.name.split(' ');
  return {
    id: t.id,
    name: t.name,
    email: t.email,
    role: t.role ?? '',
    seniority: seniorityToFront[t.seniority ?? ''] ?? 'Semi-Senior',
    origin: t.origin === 'internal' ? 'Interno' : 'Externo',
    source: t.source as ExternalSource | undefined,
    skills: t.skills.map(s => ({ name: s.name, level: levelToFront[s.level] ?? 'intermedio' })),
    status: t.status === 'available' ? 'Disponible' : t.status === 'inactive' ? 'Inactivo' : 'Asignado',
    initials: names.map(n => n[0]).join('').slice(0, 2).toUpperCase(),
    color: colorFor(t.id),
  };
}

export async function fetchTalents(params?: {
  q?: string;
  skill?: string;
  seniority?: string;
  origin?: string;
  status?: string;
}): Promise<TalentProfile[]> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.skill) query.set('skill', params.skill);
  if (params?.seniority) query.set('seniority', params.seniority);
  if (params?.origin) query.set('origin', params.origin === 'Interno' ? 'internal' : 'external');
  if (params?.status) {
    const map: Record<string, string> = { Disponible: 'available', Asignado: 'assigned', Inactivo: 'inactive' };
    query.set('status', map[params.status] ?? params.status);
  }
  const qs = query.toString();
  const { data } = await api.get<{ data: BackendTalent[] }>(`/api/talents${qs ? `?${qs}` : ''}`);
  return data.data.map(toFront);
}

export async function ingestTalentFromText(text: string): Promise<{
  name?: string; email?: string; role?: string;
  seniority?: string; skills?: { name: string; level: string }[]; summary?: string;
}> {
  const { data } = await api.post('/api/talents/ingest', { text });
  return data;
}

export async function ingestTalentFromFile(file: File): Promise<{
  name?: string; email?: string; role?: string;
  seniority?: string; skills?: { name: string; level: string }[]; summary?: string;
}> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/api/talents/ingest-file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function generateInterview(talentId: string): Promise<{
  questions: Array<{ category: string; question: string; why: string }>;
  improvements: Array<{ area: string; recommendation: string }>;
}> {
  const { data } = await api.post(`/api/talents/${talentId}/interview`);
  return data;
}

export async function createTalent(form: {
  name: string; email: string; role: string;
  seniority: Seniority; origin: Origin; source?: ExternalSource;
  skills: { name: string; level: SkillLevel }[];
}): Promise<TalentProfile> {
  const payload = {
    name: form.name, email: form.email, role: form.role,
    origin: form.origin === 'Interno' ? 'internal' : 'external',
    seniority: seniorityToBack[form.seniority],
    source: form.origin === 'Externo' ? form.source : undefined,
    skills: form.skills.map(s => ({ name: s.name, level: levelToBack[s.level] })),
    status: 'available',
  };
  const { data } = await api.post<BackendTalent>('/api/talents', payload);
  return toFront(data);
}

export async function updateTalent(id: string, form: {
  name: string; email: string; role: string;
  seniority: Seniority; origin: Origin; source?: ExternalSource;
  skills: { name: string; level: SkillLevel }[];
  status: TalentStatus;
}): Promise<TalentProfile> {
  const payload = {
    name: form.name, email: form.email, role: form.role,
    origin: form.origin === 'Interno' ? 'internal' : 'external',
    seniority: seniorityToBack[form.seniority],
    source: form.origin === 'Externo' ? form.source : undefined,
    skills: form.skills.map(s => ({ name: s.name, level: levelToBack[s.level] })),
    status: statusToBack[form.status],
  };
  const { data } = await api.put<BackendTalent>(`/api/talents/${id}`, payload);
  return toFront(data);
}

export async function updateTalentStatus(id: string, status: TalentStatus): Promise<TalentProfile> {
  const { data } = await api.patch<BackendTalent>(`/api/talents/${id}/status`, { status: statusToBack[status] });
  return toFront(data);
}

export async function deleteTalent(id: string): Promise<void> {
  await api.delete(`/api/talents/${id}`);
}

export async function fetchTalentById(id: string): Promise<TalentProfile> {
  const { data } = await api.get<BackendTalent>(`/api/talents/${id}`);
  return toFront(data);
}

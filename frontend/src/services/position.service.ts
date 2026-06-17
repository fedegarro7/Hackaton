import api from './api';
import type { Position, PositionStatus, PositionCandidate, TalentProfile } from '../data/talentDesignData';

interface BackendPosition {
  id: string; title: string; description: string;
  requiredSkills: { name: string; level: string }[];
  status: 'open' | 'in-progress' | 'covered';
  projectManagerId: string;
  assignedTalentId?: string;
  assignedTalentName?: string;
  assignedTalentRole?: string;
  candidateCount?: number;
  createdAt: string;
  managerName?: string; managerEmail?: string;
}

/** Detailed position used by the detail view (includes description and dates). */
export interface PositionDetail extends Position {
  description: string;
  requiredSkillsDetailed: { name: string; level: string }[];
  createdAt: string;
  projectManagerId: string;
}

const statusToFront: Record<string, PositionStatus> = {
  open: 'Abierta', 'in-progress': 'En proceso', covered: 'Cubierta',
};

export interface BiasCheck {
  inclusivityScore: number;
  issues: Array<{ term: string; type: string; suggestion: string; explanation: string }>;
  rewrite: string;
}

export async function checkDescriptionBias(description: string): Promise<BiasCheck> {
  const { data } = await api.post<BiasCheck>('/api/positions/check-bias', { description });
  return data;
}

const statusToBack: Record<PositionStatus, BackendPosition['status']> = {
  Abierta: 'open', 'En proceso': 'in-progress', Cubierta: 'covered',
};

function toFront(p: BackendPosition): Position {
  return {
    id: p.id,
    title: p.title,
    area: '',
    seniority: 'Senior',
    requiredSkills: p.requiredSkills.map(s => s.name),
    status: statusToFront[p.status] ?? 'Abierta',
    projectManagerId: p.projectManagerId,
    assignedTalentId: p.assignedTalentId,
    assignedTalentName: p.assignedTalentName,
    assignedTalentRole: p.assignedTalentRole,
    candidateCount: p.candidateCount ?? 0,
    managerName: p.managerName,
    managerEmail: p.managerEmail,
  };
}

function toDetail(p: BackendPosition): PositionDetail {
  return {
    ...toFront(p),
    description: p.description,
    requiredSkillsDetailed: p.requiredSkills,
    createdAt: p.createdAt,
    projectManagerId: p.projectManagerId,
  };
}

export interface FetchPositionsParams {
  status?: PositionStatus;
  managerId?: string;
  mine?: boolean;
}

/**
 * Fetches positions with optional filters.
 */
export async function fetchPositions(statusOrParams?: PositionStatus | FetchPositionsParams): Promise<Position[]> {
  let params: Record<string, string> = {};
  if (typeof statusOrParams === 'string') {
    params.status = statusToBack[statusOrParams];
  } else if (statusOrParams) {
    if (statusOrParams.status) params.status = statusToBack[statusOrParams.status];
    if (statusOrParams.managerId) params.managerId = statusOrParams.managerId;
    if (statusOrParams.mine) params.mine = 'true';
  }
  const { data } = await api.get<{ data: BackendPosition[] }>('/api/positions', { params });
  return data.data.map(toFront);
}

/** Fetches a single position by id for the detail view. */
export async function fetchPosition(id: string): Promise<PositionDetail> {
  const { data } = await api.get<BackendPosition>(`/api/positions/${id}`);
  return toDetail(data);
}

export async function createPosition(form: {
  title: string; description: string; requiredSkills: string[];
}): Promise<Position> {
  const payload = {
    title: form.title,
    description: form.description,
    requiredSkills: form.requiredSkills.map(s => ({ name: s, level: 'intermediate' })),
    status: 'open',
  };
  const { data } = await api.post<BackendPosition>('/api/positions', payload);
  return toFront(data);
}

/** Analyzes a position description with AI to suggest title, skills and seniority. */
export async function analyzePositionDescription(description: string): Promise<{
  title: string; skills: string[]; summary: string; seniority: string;
}> {
  const { data } = await api.post<{ title: string; skills: { name: string }[]; summary: string; seniority: string }>(
    '/api/positions/analyze', { description }
  );
  return {
    title: data.title ?? '',
    skills: (data.skills ?? []).map(s => s.name),
    summary: data.summary ?? '',
    seniority: data.seniority ?? '',
  };
}

/** Updates an existing position (title, description, skills and status). */
export async function updatePosition(id: string, form: {
  title: string; description: string; requiredSkills: string[]; status: PositionStatus;
}): Promise<PositionDetail> {
  const payload = {
    title: form.title,
    description: form.description,
    requiredSkills: form.requiredSkills.map(s => ({ name: s, level: 'intermediate' })),
    status: statusToBack[form.status],
  };
  const { data } = await api.put<BackendPosition>(`/api/positions/${id}`, payload);
  return toDetail(data);
}

/** Updates only the status of a position (quick change from the card). */
export async function updatePositionStatus(id: string, status: PositionStatus): Promise<Position> {
  const current = await fetchPosition(id);
  const payload = {
    title: current.title,
    description: current.description,
    requiredSkills: current.requiredSkills.map(s => ({ name: s, level: 'intermediate' })),
    status: statusToBack[status],
  };
  const { data } = await api.put<BackendPosition>(`/api/positions/${id}`, payload);
  return toFront(data);
}

/** Deletes a position by id. */
export async function deletePosition(id: string): Promise<void> {
  await api.delete(`/api/positions/${id}`);
}

// ── Candidate Management ─────────────────────────────────────────────────────────────────

const COLORS = ['#6D5AE6', '#8B73FF', '#22C55E', '#3B82F6', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899'];
const colorFor = (id: string) => COLORS[id.charCodeAt(0) % COLORS.length];

const seniorityToFront: Record<string, TalentProfile['seniority']> = {
  junior: 'Junior', 'semi-senior': 'Semi-Senior', senior: 'Senior', lead: 'Tech Lead', principal: 'Tech Lead',
};
const statusToFrontTalent: Record<string, TalentProfile['status']> = {
  available: 'Disponible', assigned: 'Asignado', inactive: 'Inactivo',
};

interface BackendTalentRaw {
  id: string; name: string; email: string;
  origin: 'internal' | 'external'; role?: string;
  seniority?: string; source?: string;
  skills: { name: string; level: string }[];
  status: string;
}

function backendTalentToProfile(t: BackendTalentRaw): TalentProfile {
  const names = t.name.trim().split(' ');
  return {
    id: t.id,
    name: t.name,
    email: t.email,
    role: t.role ?? '',
    seniority: seniorityToFront[t.seniority ?? ''] ?? 'Semi-Senior',
    origin: t.origin === 'internal' ? 'Interno' : 'Externo',
    source: t.source as TalentProfile['source'],
    skills: t.skills.map(s => ({ name: s.name, level: 'intermedio' as const })),
    status: statusToFrontTalent[t.status] ?? 'Disponible',
    initials: names.map(n => n[0]).join('').slice(0, 2).toUpperCase(),
    color: colorFor(t.id),
  };
}

interface BackendPositionCandidate {
  id: string; positionId: string; talentId: string;
  talent: BackendTalentRaw; addedAt: string; addedByName?: string;
}

function toCandidateFront(c: BackendPositionCandidate): PositionCandidate {
  return {
    id: c.id,
    positionId: c.positionId,
    talentId: c.talentId,
    talent: backendTalentToProfile(c.talent),
    addedAt: c.addedAt,
    addedByName: c.addedByName,
  };
}

/** Returns the list of candidates added to a position. */
export async function fetchPositionCandidates(positionId: string): Promise<PositionCandidate[]> {
  const { data } = await api.get<{ data: BackendPositionCandidate[]; total: number }>(
    `/api/positions/${positionId}/candidates`
  );
  return data.data.map(toCandidateFront);
}

/** Adds a talent as a candidate to a position. */
export async function addPositionCandidate(positionId: string, talentId: string): Promise<void> {
  await api.post(`/api/positions/${positionId}/candidates`, { talentId });
}

/** Removes a candidate from a position's candidate list. */
export async function removePositionCandidate(positionId: string, talentId: string): Promise<void> {
  await api.delete(`/api/positions/${positionId}/candidates/${talentId}`);
}

/** Assigns a candidate to the position (covers the position, marks talent as assigned). */
export async function assignPositionCandidate(
  positionId: string,
  talentId: string
): Promise<{ talentName: string; positionTitle: string }> {
  const { data } = await api.post<{ success: boolean; talentName: string; positionTitle: string }>(
    `/api/positions/${positionId}/assign/${talentId}`
  );
  return data;
}

/** Cancels an existing assignment (reverts talent to available, position to open/in-progress). */
export async function cancelPositionAssignment(
  positionId: string
): Promise<{ talentName: string; positionTitle: string; newStatus: string }> {
  const { data } = await api.delete<{ success: boolean; talentName: string; positionTitle: string; newStatus: string }>(
    `/api/positions/${positionId}/assignment`
  );
  return data;
}

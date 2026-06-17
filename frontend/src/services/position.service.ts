import api from './api';
import type { Position, PositionStatus } from '../data/talentDesignData';

interface BackendPosition {
  id: string; title: string; description: string;
  requiredSkills: { name: string; level: string }[];
  status: 'open' | 'in-progress' | 'covered';
  projectManagerId: string; createdAt: string;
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

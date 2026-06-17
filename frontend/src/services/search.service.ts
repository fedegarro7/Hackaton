import api, { getToken } from './api';
import type { TalentProfile, Seniority, TalentStatus } from '../data/talentDesignData';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

/**
 * Streams the assistant's natural-language answer token by token.
 * Calls `onToken` with each incremental chunk as it arrives.
 */
export async function streamAssistant(query: string, onToken: (chunk: string) => void): Promise<void> {
  const res = await fetch(`${API_BASE}/api/search/assistant-stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken() ?? ''}`,
    },
    body: JSON.stringify({ query }),
  });
  if (!res.ok || !res.body) throw new Error('stream failed');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onToken(decoder.decode(value, { stream: true }));
  }
}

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

export interface AgentAction {
  type: 'abrir_busqueda' | 'navegar' | 'crear_talento' | 'crear_posicion' | 'ejecutar_match' | 'abrir_perfil';
  params: Record<string, unknown>;
}

export interface AgentResult {
  answer: string;
  toolsUsed: Array<{ name: string; args: Record<string, unknown> }>;
  action: AgentAction | null;
}

/** Asistente agéntico: grok-4.3 decide qué herramientas ejecutar / qué acción tomar. */
export async function runAgent(query: string): Promise<AgentResult> {
  const { data } = await api.post<AgentResult>('/api/search/agent', { query });
  return { answer: data.answer ?? '', toolsUsed: data.toolsUsed ?? [], action: data.action ?? null };
}

export async function conversationalSearch(
  query: string
): Promise<Array<{ talent: TalentProfile; relevance: string }>> {
  const { data } = await api.post<{ results: Array<{ talent: BackendTalent; relevance: string }> }>(
    '/api/search/conversational', { query }
  );
  return (data.results ?? []).map(r => ({ talent: toFront(r.talent), relevance: r.relevance }));
}

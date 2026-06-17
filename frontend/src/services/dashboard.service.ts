import api from './api';

export interface PoolInsights {
  summary: string;
  skillGaps: Array<{ skill: string; severity: 'alta' | 'media' | 'baja'; detail: string }>;
  recommendations: Array<{ title: string; detail: string }>;
  strengths: string[];
}

export async function fetchPoolInsights(): Promise<PoolInsights> {
  const { data } = await api.get<PoolInsights>('/api/dashboard/insights');
  return data;
}

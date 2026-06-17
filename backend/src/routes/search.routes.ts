import { Router } from 'express';
import db from '../db/schema';
import { authenticate } from '../middleware/auth.middleware';
import { conversationalSearch, streamAssistantResponse, runAssistantAgent } from '../services/ai.service';
import type { Talent } from '../types';

const router = Router();

const loadTalents = (): Talent[] => {
  const rows = db.prepare('SELECT * FROM talents').all() as Record<string, unknown>[];
  return rows.map(r => ({
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    origin: r.origin as 'internal' | 'external',
    role: r.role as string | undefined,
    seniority: r.seniority as Talent['seniority'],
    source: r.source as string | undefined,
    skills: JSON.parse(r.skills_json as string),
    status: r.status as Talent['status'],
    summary: r.summary as string | undefined,
    createdAt: r.created_at as string,
  }));
};

router.post('/assistant-stream', authenticate, async (req, res) => {
  const { query } = req.body as { query: string };
  if (!query) { res.status(400).json({ error: 'query is required' }); return; }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Accel-Buffering', 'no');

  try {
    const stream = await streamAssistantResponse(query, loadTalents());
    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content ?? '';
      if (token) res.write(token);
    }
    res.end();
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: 'stream failed', details: (err as Error).message });
    } else {
      res.end();
    }
  }
});

router.post('/agent', authenticate, async (req, res) => {
  const { query } = req.body as { query: string };
  if (!query) { res.status(400).json({ error: 'query is required' }); return; }

  const seniorityMap: Record<string, string> = {
    junior: 'junior', 'semi-senior': 'semi-senior', senior: 'senior', lead: 'lead', principal: 'principal',
  };
  const statusMap: Record<string, string> = { disponible: 'available', asignado: 'assigned', inactivo: 'inactive' };
  const originMap: Record<string, string> = { interno: 'internal', externo: 'external' };

  try {
    const result = await runAssistantAgent(query, {
      buscar_talentos: ({ skill, seniority, estado, origen }) => {
        let list = loadTalents();
        if (skill) list = list.filter(t => t.skills.some(s => s.name.toLowerCase().includes(skill.toLowerCase())));
        if (seniority) list = list.filter(t => t.seniority === (seniorityMap[seniority] ?? seniority));
        if (estado) list = list.filter(t => t.status === (statusMap[estado] ?? estado));
        if (origen) list = list.filter(t => t.origin === (originMap[origen] ?? origen));
        return list.map(t => ({
          name: t.name, role: t.role, seniority: t.seniority, status: t.status,
          origin: t.origin, skills: t.skills.map(s => s.name),
        }));
      },
      estadisticas_pool: () => {
        const talents = loadTalents();
        const openPositions = (db.prepare("SELECT COUNT(*) as n FROM positions WHERE status = 'open'").get() as { n: number }).n;
        return {
          total: talents.length,
          disponibles: talents.filter(t => t.status === 'available').length,
          asignados: talents.filter(t => t.status === 'assigned').length,
          inactivos: talents.filter(t => t.status === 'inactive').length,
          posicionesAbiertas: openPositions,
        };
      },
      resolver_posicion: (titulo) => {
        const q = titulo.trim().toLowerCase();
        const rows = db.prepare('SELECT id, title FROM positions').all() as Array<{ id: string; title: string }>;
        const hit = rows.find(r => r.title.toLowerCase().includes(q)) ?? rows.find(r => q.includes(r.title.toLowerCase()));
        return hit ?? null;
      },
      resolver_talento: (nombre) => {
        const q = nombre.trim().toLowerCase();
        const rows = db.prepare('SELECT id, name FROM talents').all() as Array<{ id: string; name: string }>;
        const hit = rows.find(r => r.name.toLowerCase().includes(q)) ?? rows.find(r => q.includes(r.name.toLowerCase()));
        return hit ?? null;
      },
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'agent failed', details: (err as Error).message });
  }
});

router.post('/conversational', authenticate, async (req, res) => {
  const { query } = req.body as { query: string };
  if (!query) { res.status(400).json({ error: 'query is required' }); return; }

  const rows = db.prepare('SELECT * FROM talents').all() as Record<string, unknown>[];
  const talents: Talent[] = rows.map(r => ({
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    origin: r.origin as 'internal' | 'external',
    role: r.role as string | undefined,
    seniority: r.seniority as Talent['seniority'],
    source: r.source as string | undefined,
    skills: JSON.parse(r.skills_json as string),
    status: r.status as Talent['status'],
    summary: r.summary as string | undefined,
    createdAt: r.created_at as string,
  }));

  try {
    const results = await conversationalSearch(query, talents);
    res.json(results);
  } catch (err) {
    // AI not available — fallback to keyword search
    console.warn('AI search failed, using keyword fallback:', (err as Error).message);
    const keywords = query
      .toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 2);

    const matched = talents.filter(t => {
      const haystack = [
        t.name,
        t.role ?? '',
        t.seniority ?? '',
        t.summary ?? '',
        t.origin,
        ...t.skills.map(s => s.name),
      ]
        .join(' ')
        .toLowerCase();
      return keywords.some(kw => haystack.includes(kw));
    });

    res.json({ results: matched.map(t => ({ talent: t, relevance: 'Coincidencia por palabra clave' })) });
  }
});

export default router;

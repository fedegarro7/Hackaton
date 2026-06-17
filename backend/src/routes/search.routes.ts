import { Router } from 'express';
import db from '../db/schema';
import { authenticate } from '../middleware/auth.middleware';
import { conversationalSearch, streamAssistantResponse } from '../services/ai.service';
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

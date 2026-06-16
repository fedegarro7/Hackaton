import { Router } from 'express';
import db from '../db/schema';
import { authenticate } from '../middleware/auth.middleware';
import { conversationalSearch } from '../services/ai.service';
import type { Talent } from '../types';

const router = Router();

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
    res.status(500).json({ error: 'Search failed', details: (err as Error).message });
  }
});

export default router;

import { Router } from 'express';
import db from '../db/schema';
import { authenticate } from '../middleware/auth.middleware';
import { matchCandidatesToPosition } from '../services/ai.service';
import type { Talent, Position } from '../types';

const router = Router();

router.post('/:positionId', authenticate, async (req, res) => {
  const row = db.prepare('SELECT * FROM positions WHERE id = ?').get(req.params.positionId) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Position not found' }); return; }

  const position: Position = {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string,
    requiredSkills: JSON.parse(row.required_skills_json as string),
    status: row.status as Position['status'],
    projectManagerId: row.project_manager_id as string,
    createdAt: row.created_at as string,
  };

  const rows = db.prepare("SELECT * FROM talents WHERE status = 'available'").all() as Record<string, unknown>[];
  const candidates: Talent[] = rows.map(r => ({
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

  if (candidates.length === 0) { res.json({ data: [], total: 0 }); return; }

  try {
    const matches = await matchCandidatesToPosition(position, candidates);
    res.json({ data: matches, total: matches.length });
  } catch (err) {
    res.status(500).json({ error: 'Matching failed', details: (err as Error).message });
  }
});

export default router;

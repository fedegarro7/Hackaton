import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema';
import { authenticate, type AuthRequest } from '../middleware/auth.middleware';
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

router.post('/:positionId/select/:talentId', authenticate, (req: AuthRequest, res) => {
  const { positionId, talentId } = req.params;

  try {
    const selectCandidate = db.transaction(() => {
      const talent = db.prepare('SELECT id, name, status FROM talents WHERE id = ?').get(talentId) as
        | { id: string; name: string; status: string } | undefined;
      const position = db.prepare('SELECT id, title, status FROM positions WHERE id = ?').get(positionId) as
        | { id: string; title: string; status: string } | undefined;

      if (!talent) throw Object.assign(new Error('Talento no encontrado'), { status: 404 });
      if (!position) throw Object.assign(new Error('Posición no encontrada'), { status: 404 });
      if (talent.status === 'assigned') throw Object.assign(
        new Error(`El talento "${talent.name}" ya está asignado a otra posición`), { status: 409 }
      );
      if (position.status === 'covered') throw Object.assign(
        new Error(`La posición "${position.title}" ya está cubierta`), { status: 409 }
      );

      db.prepare('UPDATE talents SET status = ? WHERE id = ?').run('assigned', talentId);
      db.prepare('UPDATE positions SET status = ?, assigned_talent_id = ? WHERE id = ?')
        .run('covered', talentId, positionId);

      // Ensure the talent is recorded as a candidate (for history)
      const existing = db.prepare('SELECT id FROM position_candidates WHERE position_id = ? AND talent_id = ?')
        .get(positionId, talentId);
      if (!existing) {
        db.prepare('INSERT INTO position_candidates (id, position_id, talent_id, added_by) VALUES (?, ?, ?, ?)')
          .run(uuidv4(), positionId, talentId, (req as AuthRequest).user!.id);
      }

      return { talentName: talent.name, positionTitle: position.title };
    });

    const result = selectCandidate();
    res.json({ success: true, ...result });
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status ?? 500).json({ error: error.message });
  }
});

export default router;

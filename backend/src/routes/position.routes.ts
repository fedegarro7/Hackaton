import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema';
import { authenticate, type AuthRequest } from '../middleware/auth.middleware';
import { analyzeJobDescription, detectBiasInDescription } from '../services/ai.service';
import type { Position } from '../types';

const router = Router();

const parsePosition = (row: Record<string, unknown>): Position => ({
  id: row.id as string,
  title: row.title as string,
  description: row.description as string,
  requiredSkills: JSON.parse(row.required_skills_json as string),
  status: row.status as Position['status'],
  projectManagerId: row.project_manager_id as string,
  createdAt: row.created_at as string,
});

router.get('/', authenticate, (req, res) => {
  const { status } = req.query as { status?: string };
  const query = status
    ? 'SELECT * FROM positions WHERE status = ? ORDER BY created_at DESC'
    : 'SELECT * FROM positions ORDER BY created_at DESC';
  const rows = (status
    ? db.prepare(query).all(status)
    : db.prepare(query).all()) as Record<string, unknown>[];
  res.json({ data: rows.map(parsePosition), total: rows.length });
});

router.get('/:id', authenticate, (req, res) => {
  const row = db.prepare('SELECT * FROM positions WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) { res.status(404).json({ error: 'Position not found' }); return; }
  res.json(parsePosition(row));
});

router.post('/analyze', authenticate, async (req, res) => {
  const { description } = req.body as { description: string };
  if (!description) { res.status(400).json({ error: 'description is required' }); return; }
  try {
    const analyzed = await analyzeJobDescription(description);
    res.json(analyzed);
  } catch (err) {
    res.status(500).json({ error: 'AI analysis failed', details: (err as Error).message });
  }
});

router.post('/check-bias', authenticate, async (req, res) => {
  const { description } = req.body as { description: string };
  if (!description) { res.status(400).json({ error: 'description is required' }); return; }
  try {
    const result = await detectBiasInDescription(description);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Bias detection failed', details: (err as Error).message });
  }
});

router.post('/', authenticate, (req: AuthRequest, res) => {
  const position = req.body as Omit<Position, 'id' | 'createdAt' | 'projectManagerId'>;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO positions (id, title, description, required_skills_json, status, project_manager_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, position.title, position.description,
         JSON.stringify(position.requiredSkills), position.status ?? 'open', req.user!.id);
  const created = db.prepare('SELECT * FROM positions WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json(parsePosition(created));
});

router.put('/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const position = req.body as Partial<Position>;
  const result = db.prepare(`
    UPDATE positions SET title=?, description=?, required_skills_json=?, status=? WHERE id=?
  `).run(position.title, position.description, JSON.stringify(position.requiredSkills), position.status, id);
  if (result.changes === 0) { res.status(404).json({ error: 'Position not found' }); return; }
  const updated = db.prepare('SELECT * FROM positions WHERE id = ?').get(id) as Record<string, unknown>;
  res.json(parsePosition(updated));
});

router.delete('/:id', authenticate, (req, res) => {
  const result = db.prepare('DELETE FROM positions WHERE id = ?').run(req.params.id);
  if (result.changes === 0) { res.status(404).json({ error: 'Position not found' }); return; }
  res.status(204).send();
});

export default router;

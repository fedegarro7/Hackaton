import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema';
import { authenticate, requireAnyRole, type AuthRequest } from '../middleware/auth.middleware';
import { analyzeJobDescription, detectBiasInDescription } from '../services/ai.service';
import type { Position } from '../types';

const router = Router();

interface PositionRow extends Record<string, unknown> {
  id: string; title: string; description: string;
  required_skills_json: string; status: string;
  project_manager_id: string; created_at: string;
  manager_name: string | null; manager_email: string;
}

const parsePosition = (row: PositionRow): Position & { managerName: string; managerEmail: string } => ({
  id: row.id,
  title: row.title,
  description: row.description,
  requiredSkills: JSON.parse(row.required_skills_json),
  status: row.status as Position['status'],
  projectManagerId: row.project_manager_id,
  createdAt: row.created_at,
  managerName: row.manager_name ?? row.manager_email,
  managerEmail: row.manager_email,
});

const BASE_QUERY = `
  SELECT p.*, u.name as manager_name, u.email as manager_email
  FROM positions p
  LEFT JOIN users u ON p.project_manager_id = u.id
`;

router.get('/', authenticate, (req: AuthRequest, res) => {
  const { status, managerId, mine } = req.query as { status?: string; managerId?: string; mine?: string };

  let query = BASE_QUERY + ' WHERE 1=1';
  const params: string[] = [];

  if (status) { query += ' AND p.status = ?'; params.push(status); }
  if (mine === 'true' && req.user) { query += ' AND p.project_manager_id = ?'; params.push(req.user.id); }
  else if (managerId) { query += ' AND p.project_manager_id = ?'; params.push(managerId); }

  query += ' ORDER BY p.created_at DESC';
  const rows = db.prepare(query).all(...params) as PositionRow[];
  res.json({ data: rows.map(parsePosition), total: rows.length });
});

router.get('/:id', authenticate, (req, res) => {
  const row = db.prepare(BASE_QUERY + ' WHERE p.id = ?').get(req.params.id) as PositionRow | undefined;
  if (!row) { res.status(404).json({ error: 'Position not found' }); return; }
  res.json(parsePosition(row));
});

router.post('/analyze', authenticate, requireAnyRole('admin', 'project_manager'), async (req, res) => {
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

router.post('/', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  const position = req.body as Omit<Position, 'id' | 'createdAt' | 'projectManagerId'>;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO positions (id, title, description, required_skills_json, status, project_manager_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, position.title, position.description,
         JSON.stringify(position.requiredSkills), position.status ?? 'open', req.user!.id);
  const created = db.prepare(BASE_QUERY + ' WHERE p.id = ?').get(id) as PositionRow;
  res.status(201).json(parsePosition(created));
});

router.put('/:id', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT project_manager_id FROM positions WHERE id = ?').get(id) as
    { project_manager_id: string } | undefined;
  if (!existing) { res.status(404).json({ error: 'Position not found' }); return; }
  if (req.user!.role !== 'admin' && existing.project_manager_id !== req.user!.id) {
    res.status(403).json({ error: 'Only the owning project manager or admin can edit this position' });
    return;
  }
  const position = req.body as Partial<Position>;
  db.prepare(`
    UPDATE positions SET title=?, description=?, required_skills_json=?, status=? WHERE id=?
  `).run(position.title, position.description, JSON.stringify(position.requiredSkills), position.status, id);
  const updated = db.prepare(BASE_QUERY + ' WHERE p.id = ?').get(id) as PositionRow;
  res.json(parsePosition(updated));
});

router.delete('/:id', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  const existing = db.prepare('SELECT project_manager_id FROM positions WHERE id = ?').get(req.params.id) as
    { project_manager_id: string } | undefined;
  if (!existing) { res.status(404).json({ error: 'Position not found' }); return; }
  if (req.user!.role !== 'admin' && existing.project_manager_id !== req.user!.id) {
    res.status(403).json({ error: 'Only the owning project manager or admin can delete this position' });
    return;
  }
  db.prepare('DELETE FROM positions WHERE id = ?').run(req.params.id);
  res.status(204).send();
});

export default router;

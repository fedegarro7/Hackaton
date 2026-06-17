import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema';
import { authenticate, requireAnyRole, type AuthRequest } from '../middleware/auth.middleware';
import { analyzeJobDescription, detectBiasInDescription } from '../services/ai.service';
import type { Position, Talent, PositionCandidate } from '../types';

const router = Router();

interface PositionRow extends Record<string, unknown> {
  id: string; title: string; description: string;
  required_skills_json: string; status: string;
  project_manager_id: string; assigned_talent_id: string | null; created_at: string;
  manager_name: string | null; manager_email: string;
  assigned_talent_name: string | null; assigned_talent_role: string | null;
  candidate_count: number;
}

const parsePosition = (row: PositionRow): Position & {
  managerName: string; managerEmail: string;
  assignedTalentName?: string; assignedTalentRole?: string;
  candidateCount: number;
} => ({
  id: row.id,
  title: row.title,
  description: row.description,
  requiredSkills: JSON.parse(row.required_skills_json),
  status: row.status as Position['status'],
  projectManagerId: row.project_manager_id,
  assignedTalentId: row.assigned_talent_id ?? undefined,
  createdAt: row.created_at,
  managerName: row.manager_name ?? row.manager_email,
  managerEmail: row.manager_email,
  assignedTalentName: row.assigned_talent_name ?? undefined,
  assignedTalentRole: row.assigned_talent_role ?? undefined,
  candidateCount: row.candidate_count ?? 0,
});

const BASE_QUERY = `
  SELECT p.*,
         u.name as manager_name, u.email as manager_email,
         at.name as assigned_talent_name, at.role as assigned_talent_role,
         (SELECT COUNT(*) FROM position_candidates pc WHERE pc.position_id = p.id) as candidate_count
  FROM positions p
  LEFT JOIN users u ON p.project_manager_id = u.id
  LEFT JOIN talents at ON p.assigned_talent_id = at.id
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

// ── Candidate Management ──────────────────────────────────────────────────────────────────

const parseTalentRow = (r: Record<string, unknown>): Talent => ({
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
});

router.get('/:id/candidates', authenticate, (req, res) => {
  const position = db.prepare('SELECT id FROM positions WHERE id = ?').get(req.params.id);
  if (!position) { res.status(404).json({ error: 'Position not found' }); return; }

  const rows = db.prepare(`
    SELECT pc.id, pc.position_id, pc.talent_id, pc.added_at, pc.added_by,
           u.name AS added_by_name,
           t.id AS t_id, t.name AS t_name, t.email AS t_email, t.origin AS t_origin,
           t.role AS t_role, t.seniority AS t_seniority, t.source AS t_source,
           t.skills_json AS t_skills_json, t.status AS t_status,
           t.summary AS t_summary, t.created_at AS t_created_at
    FROM position_candidates pc
    JOIN talents t ON pc.talent_id = t.id
    LEFT JOIN users u ON pc.added_by = u.id
    WHERE pc.position_id = ?
    ORDER BY pc.added_at ASC
  `).all(req.params.id) as Record<string, unknown>[];

  const candidates: PositionCandidate[] = rows.map(r => ({
    id: r.id as string,
    positionId: r.position_id as string,
    talentId: r.talent_id as string,
    addedAt: r.added_at as string,
    addedBy: r.added_by as string,
    addedByName: r.added_by_name as string | undefined,
    talent: parseTalentRow({
      id: r.t_id, name: r.t_name, email: r.t_email, origin: r.t_origin,
      role: r.t_role, seniority: r.t_seniority, source: r.t_source,
      skills_json: r.t_skills_json, status: r.t_status,
      summary: r.t_summary, created_at: r.t_created_at,
    }),
  }));

  res.json({ data: candidates, total: candidates.length });
});

router.post('/:id/candidates', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  const { talentId } = req.body as { talentId: string };
  if (!talentId) { res.status(400).json({ error: 'talentId is required' }); return; }

  try {
    const result = db.transaction(() => {
      const position = db.prepare('SELECT id, status, project_manager_id FROM positions WHERE id = ?')
        .get(req.params.id) as { id: string; status: string; project_manager_id: string } | undefined;
      if (!position) throw Object.assign(new Error('Posición no encontrada'), { status: 404 });
      if (position.status === 'covered') {
        throw Object.assign(new Error('No se pueden agregar candidatos a una posición cubierta'), { status: 409 });
      }
      if (req.user!.role !== 'admin' && position.project_manager_id !== req.user!.id) {
        throw Object.assign(new Error('Solo el project manager dueño o un admin puede gestionar candidatos'), { status: 403 });
      }

      const talent = db.prepare('SELECT id, name FROM talents WHERE id = ?').get(talentId) as
        { id: string; name: string } | undefined;
      if (!talent) throw Object.assign(new Error('Talento no encontrado'), { status: 404 });

      const existing = db.prepare('SELECT id FROM position_candidates WHERE position_id = ? AND talent_id = ?')
        .get(req.params.id, talentId);
      if (existing) throw Object.assign(new Error('El talento ya es candidato de esta posición'), { status: 409 });

      db.prepare('INSERT INTO position_candidates (id, position_id, talent_id, added_by) VALUES (?, ?, ?, ?)')
        .run(uuidv4(), req.params.id, talentId, req.user!.id);

      if (position.status === 'open') {
        db.prepare("UPDATE positions SET status = 'in-progress' WHERE id = ?").run(req.params.id);
      }

      return { talentName: talent.name };
    })();
    res.status(201).json({ success: true, ...result });
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status ?? 500).json({ error: error.message });
  }
});

router.delete('/:id/candidates/:talentId', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  try {
    db.transaction(() => {
      const position = db.prepare('SELECT id, status, project_manager_id FROM positions WHERE id = ?')
        .get(req.params.id) as { id: string; status: string; project_manager_id: string } | undefined;
      if (!position) throw Object.assign(new Error('Posición no encontrada'), { status: 404 });
      if (position.status === 'covered') {
        throw Object.assign(new Error('No se pueden quitar candidatos de una posición cubierta'), { status: 409 });
      }
      if (req.user!.role !== 'admin' && position.project_manager_id !== req.user!.id) {
        throw Object.assign(new Error('Solo el project manager dueño o un admin puede gestionar candidatos'), { status: 403 });
      }

      const candidate = db.prepare('SELECT id FROM position_candidates WHERE position_id = ? AND talent_id = ?')
        .get(req.params.id, req.params.talentId);
      if (!candidate) throw Object.assign(new Error('Candidato no encontrado en esta posición'), { status: 404 });

      db.prepare('DELETE FROM position_candidates WHERE position_id = ? AND talent_id = ?')
        .run(req.params.id, req.params.talentId);

      // If no more candidates remain, revert position to 'open'
      const remaining = db.prepare('SELECT COUNT(*) AS cnt FROM position_candidates WHERE position_id = ?')
        .get(req.params.id) as { cnt: number };
      if (remaining.cnt === 0 && position.status === 'in-progress') {
        db.prepare("UPDATE positions SET status = 'open' WHERE id = ?").run(req.params.id);
      }
    })();
    res.status(204).send();
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status ?? 500).json({ error: error.message });
  }
});

// POST /:id/assign/:talentId — Assign a candidate to the position (covers it)
router.post('/:id/assign/:talentId', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  const { id: positionId, talentId } = req.params;

  try {
    const result = db.transaction(() => {
      const talent = db.prepare('SELECT id, name, status FROM talents WHERE id = ?').get(talentId) as
        { id: string; name: string; status: string } | undefined;
      const position = db.prepare('SELECT id, title, status, project_manager_id FROM positions WHERE id = ?').get(positionId) as
        { id: string; title: string; status: string; project_manager_id: string } | undefined;

      if (!talent) throw Object.assign(new Error('Talento no encontrado'), { status: 404 });
      if (!position) throw Object.assign(new Error('Posición no encontrada'), { status: 404 });
      if (req.user!.role !== 'admin' && position.project_manager_id !== req.user!.id) {
        throw Object.assign(new Error('Solo el project manager dueño o un admin puede asignar candidatos'), { status: 403 });
      }
      if (talent.status === 'assigned') {
        throw Object.assign(new Error(`El talento "${talent.name}" ya está asignado a otra posición`), { status: 409 });
      }
      if (position.status === 'covered') {
        throw Object.assign(new Error(`La posición "${position.title}" ya está cubierta`), { status: 409 });
      }

      // Ensure the talent is in position_candidates
      const existing = db.prepare('SELECT id FROM position_candidates WHERE position_id = ? AND talent_id = ?')
        .get(positionId, talentId);
      if (!existing) {
        db.prepare('INSERT INTO position_candidates (id, position_id, talent_id, added_by) VALUES (?, ?, ?, ?)')
          .run(uuidv4(), positionId, talentId, req.user!.id);
      }

      db.prepare('UPDATE talents SET status = ? WHERE id = ?').run('assigned', talentId);
      db.prepare('UPDATE positions SET status = ?, assigned_talent_id = ? WHERE id = ?')
        .run('covered', talentId, positionId);

      return { talentName: talent.name, positionTitle: position.title };
    })();
    res.json({ success: true, ...result });
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status ?? 500).json({ error: error.message });
  }
});

// DELETE /:id/assignment — Cancel assignment (revert states)
router.delete('/:id/assignment', authenticate, requireAnyRole('admin', 'project_manager'), (req: AuthRequest, res) => {
  try {
    const result = db.transaction(() => {
      const position = db.prepare('SELECT id, title, status, project_manager_id, assigned_talent_id FROM positions WHERE id = ?')
        .get(req.params.id) as
        { id: string; title: string; status: string; project_manager_id: string; assigned_talent_id: string | null } | undefined;

      if (!position) throw Object.assign(new Error('Posición no encontrada'), { status: 404 });
      if (position.status !== 'covered') {
        throw Object.assign(new Error('La posición no tiene una asignación activa'), { status: 409 });
      }
      if (req.user!.role !== 'admin' && position.project_manager_id !== req.user!.id) {
        throw Object.assign(new Error('Solo el project manager dueño o un admin puede cancelar asignaciones'), { status: 403 });
      }
      if (!position.assigned_talent_id) {
        throw Object.assign(new Error('No hay talento asignado registrado para esta posición'), { status: 409 });
      }

      // Revert talent to available
      db.prepare("UPDATE talents SET status = 'available' WHERE id = ?").run(position.assigned_talent_id);

      // Determine new position status: in-progress if candidates remain, open otherwise
      const remaining = db.prepare('SELECT COUNT(*) AS cnt FROM position_candidates WHERE position_id = ?')
        .get(req.params.id) as { cnt: number };
      const newStatus = remaining.cnt > 0 ? 'in-progress' : 'open';

      db.prepare('UPDATE positions SET status = ?, assigned_talent_id = NULL WHERE id = ?')
        .run(newStatus, req.params.id);

      const talentRow = db.prepare('SELECT name FROM talents WHERE id = ?').get(position.assigned_talent_id) as
        { name: string } | undefined;

      return { talentName: talentRow?.name ?? position.assigned_talent_id, positionTitle: position.title, newStatus };
    })();
    res.json({ success: true, ...result });
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status ?? 500).json({ error: error.message });
  }
});

export default router;

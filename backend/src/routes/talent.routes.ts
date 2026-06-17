import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/schema';
import { authenticate, requireAnyRole } from '../middleware/auth.middleware';
import { ingestTalentFromText, generateInterviewGuide } from '../services/ai.service';
import type { Talent, Skill } from '../types';

const router = Router();

const parseTalent = (row: Record<string, unknown>): Talent => ({
  id: row.id as string,
  name: row.name as string,
  email: row.email as string,
  origin: row.origin as 'internal' | 'external',
  role: row.role as string | undefined,
  seniority: row.seniority as Talent['seniority'],
  source: row.source as string | undefined,
  skills: JSON.parse(row.skills_json as string),
  status: row.status as Talent['status'],
  summary: row.summary as string | undefined,
  createdAt: row.created_at as string,
});

router.get('/', authenticate, (req, res) => {
  const { origin, status, seniority, skill, q } = req.query as Record<string, string>;
  let query = 'SELECT * FROM talents WHERE 1=1';
  const params: string[] = [];

  if (origin) { query += ' AND origin = ?'; params.push(origin); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  if (seniority) { query += ' AND seniority = ?'; params.push(seniority); }
  if (q) { query += ' AND (name LIKE ? OR role LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }

  let rows = db.prepare(query).all(...params) as Record<string, unknown>[];

  if (skill) {
    rows = rows.filter(r => {
      const skills: Skill[] = JSON.parse(r.skills_json as string);
      return skills.some(s => s.name.toLowerCase().includes(skill.toLowerCase()));
    });
  }

  res.json({ data: rows.map(parseTalent), total: rows.length });
});

router.post('/ingest', authenticate, requireAnyRole('admin', 'hr'), async (req, res) => {
  const { text } = req.body as { text: string };
  if (!text) { res.status(400).json({ error: 'text is required' }); return; }
  try {
    const extracted = await ingestTalentFromText(text);
    res.json(extracted);
  } catch (err) {
    res.status(500).json({ error: 'AI ingestion failed', details: (err as Error).message });
  }
});

router.post('/:id/interview', authenticate, async (req, res) => {
  const row = db.prepare('SELECT * FROM talents WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Talent not found' }); return; }
  try {
    const guide = await generateInterviewGuide(parseTalent(row));
    res.json(guide);
  } catch (err) {
    res.status(500).json({ error: 'Interview guide generation failed', details: (err as Error).message });
  }
});

router.post('/', authenticate, requireAnyRole('admin', 'hr'), (req, res) => {
  const talent = req.body as Omit<Talent, 'id' | 'createdAt'>;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO talents (id, name, email, origin, role, seniority, source, skills_json, status, summary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, talent.name, talent.email, talent.origin, talent.role ?? null,
         talent.seniority ?? null, talent.source ?? null,
         JSON.stringify(talent.skills), talent.status ?? 'available', talent.summary ?? null);
  const created = db.prepare('SELECT * FROM talents WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json(parseTalent(created));
});

router.get('/:id', authenticate, (req, res) => {
  const row = db.prepare('SELECT * FROM talents WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Talent not found' }); return; }
  res.json(parseTalent(row));
});

router.patch('/:id/status', authenticate, requireAnyRole('admin', 'hr'), (req, res) => {
  const { id } = req.params;
  const { status } = req.body as { status: string };
  const validStatuses: Talent['status'][] = ['available', 'assigned', 'inactive'];
  if (!validStatuses.includes(status as Talent['status'])) {
    res.status(400).json({ error: 'Invalid status value' });
    return;
  }
  const result = db.prepare('UPDATE talents SET status=? WHERE id=?').run(status, id);
  if (result.changes === 0) { res.status(404).json({ error: 'Talent not found' }); return; }
  const updated = db.prepare('SELECT * FROM talents WHERE id = ?').get(id) as Record<string, unknown>;
  res.json(parseTalent(updated));
});

router.put('/:id', authenticate, requireAnyRole('admin', 'hr'), (req, res) => {
  const { id } = req.params;
  const talent = req.body as Partial<Talent>;
  const result = db.prepare(`
    UPDATE talents SET name=?, email=?, origin=?, role=?, seniority=?, source=?, skills_json=?, status=?, summary=?
    WHERE id=?
  `).run(talent.name, talent.email, talent.origin, talent.role ?? null,
         talent.seniority ?? null, talent.source ?? null,
         JSON.stringify(talent.skills), talent.status, talent.summary ?? null, id);
  if (result.changes === 0) { res.status(404).json({ error: 'Talent not found' }); return; }
  const updated = db.prepare('SELECT * FROM talents WHERE id = ?').get(id) as Record<string, unknown>;
  res.json(parseTalent(updated));
});

router.delete('/:id', authenticate, requireAnyRole('admin', 'hr'), (req, res) => {
  const result = db.prepare('DELETE FROM talents WHERE id = ?').run(req.params.id);
  if (result.changes === 0) { res.status(404).json({ error: 'Talent not found' }); return; }
  res.status(204).send();
});

export default router;

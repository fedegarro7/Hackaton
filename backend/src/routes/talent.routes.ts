import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import mammoth from 'mammoth';
import db from '../db/schema';
import { authenticate, requireAnyRole } from '../middleware/auth.middleware';
import { ingestTalentFromText, generateInterviewGuide } from '../services/ai.service';
import type { Talent, Skill } from '../types';

// ── Config ────────────────────────────────────────────────────────────────────
const FILE_UPLOAD_MAX_BYTES = parseInt(process.env.FILE_UPLOAD_MAX_BYTES ?? String(10 * 1024 * 1024), 10);
const ALLOWED_MIME_TYPES = new Set([
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_EXTENSIONS = new Set(['.txt', '.docx']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FILE_UPLOAD_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = '.' + file.originalname.split('.').pop()?.toLowerCase();
    if (ALLOWED_MIME_TYPES.has(file.mimetype) || ALLOWED_EXTENSIONS.has(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos .txt o .docx'));
    }
  },
});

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

// POST /api/talents/ingest-file — sube un archivo .docx o .txt, extrae texto y llama a la IA
router.post(
  '/ingest-file',
  authenticate,
  requireAnyRole('admin', 'hr'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: `El archivo supera el tamaño máximo permitido de ${Math.round(FILE_UPLOAD_MAX_BYTES / (1024 * 1024))} MB.`,
        });
        return;
      }
      if (err) {
        res.status(400).json({ error: (err as Error).message });
        return;
      }
      next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Se requiere un archivo (.docx o .txt).' });
      return;
    }

    let text = '';
    try {
      const ext = req.file.originalname.split('.').pop()?.toLowerCase();
      if (ext === 'docx') {
        const result = await mammoth.extractRawText({ buffer: req.file.buffer });
        text = result.value;
      } else {
        text = req.file.buffer.toString('utf-8');
      }
    } catch (err) {
      res.status(422).json({ error: 'No se pudo leer el archivo.', details: (err as Error).message });
      return;
    }

    if (!text.trim()) {
      res.status(422).json({ error: 'El archivo está vacío o no contiene texto legible.' });
      return;
    }

    try {
      const extracted = await ingestTalentFromText(text);
      res.json(extracted);
    } catch (err) {
      res.status(500).json({ error: 'Error al procesar con IA.', details: (err as Error).message });
    }
  },
);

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

import { Router } from 'express';
import db from '../db/schema';
import { authenticate } from '../middleware/auth.middleware';
import { generatePoolInsights } from '../services/ai.service';
import type { Talent, Position } from '../types';

const router = Router();

router.get('/stats', authenticate, (_req, res) => {
  const { availableTalents } = db
    .prepare("SELECT COUNT(*) as availableTalents FROM talents WHERE status = 'available'")
    .get() as { availableTalents: number };

  const { openPositions } = db
    .prepare("SELECT COUNT(*) as openPositions FROM positions WHERE status = 'open'")
    .get() as { openPositions: number };

  res.json({ availableTalents, openPositions });
});

router.get('/insights', authenticate, async (_req, res) => {
  try {
    const talentRows = db.prepare("SELECT * FROM talents WHERE status != 'inactive'").all() as Record<string, unknown>[];
    const positionRows = db.prepare("SELECT * FROM positions WHERE status = 'open'").all() as Record<string, unknown>[];

    const talents = talentRows.map(r => ({
      name: r.name as string,
      seniority: r.seniority as Talent['seniority'],
      status: r.status as Talent['status'],
      origin: r.origin as Talent['origin'],
      skills: JSON.parse(r.skills_json as string),
    })) as Talent[];

    const positions = positionRows.map(r => ({
      title: r.title as string,
      requiredSkills: JSON.parse(r.required_skills_json as string),
    })) as Position[];

    const insights = await generatePoolInsights(talents, positions);
    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: 'Pool insights generation failed', details: (err as Error).message });
  }
});

export default router;

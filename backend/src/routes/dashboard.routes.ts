import { Router } from 'express';
import db from '../db/schema';
import { authenticate } from '../middleware/auth.middleware';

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

export default router;

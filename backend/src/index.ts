import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import './db/schema';
// Seeds idempotentes (INSERT OR IGNORE): pueblan talentos y posiciones al arrancar.
import './seed-talents';
import './seed-positions';

dotenv.config();

import authRoutes from './routes/auth.routes';
import talentRoutes from './routes/talent.routes';
import positionRoutes from './routes/position.routes';
import matchRoutes from './routes/match.routes';
import searchRoutes from './routes/search.routes';
import dashboardRoutes from './routes/dashboard.routes';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/talents', talentRoutes);
app.use('/api/positions', positionRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error', details: err.message });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});

export default app;

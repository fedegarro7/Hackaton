import { Router } from 'express';
import { compareSync } from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/schema';

const router = Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as {
    id: string; email: string; password_hash: string; role: string;
  } | undefined;

  if (!user || !compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '8h' }
  );
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

export default router;

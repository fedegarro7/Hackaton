import Database from 'better-sqlite3';
import { hashSync } from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DB_PATH ?? './data/talent_match.db';
const dir = path.dirname(path.resolve(DB_PATH));
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

export const db = new Database(path.resolve(DB_PATH));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'project_manager', 'hr')),
    name TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS talents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    origin TEXT NOT NULL CHECK(origin IN ('internal', 'external')),
    role TEXT,
    seniority TEXT CHECK(seniority IN ('junior', 'semi-senior', 'senior', 'lead', 'principal')),
    source TEXT,
    skills_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'assigned', 'inactive')),
    summary TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS positions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    required_skills_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in-progress', 'covered')),
    project_manager_id TEXT NOT NULL,
    assigned_talent_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (project_manager_id) REFERENCES users(id),
    FOREIGN KEY (assigned_talent_id) REFERENCES talents(id)
  );

  CREATE TABLE IF NOT EXISTS position_candidates (
    id TEXT PRIMARY KEY,
    position_id TEXT NOT NULL,
    talent_id TEXT NOT NULL,
    added_at TEXT NOT NULL DEFAULT (datetime('now')),
    added_by TEXT NOT NULL,
    UNIQUE(position_id, talent_id),
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE,
    FOREIGN KEY (talent_id) REFERENCES talents(id),
    FOREIGN KEY (added_by) REFERENCES users(id)
  );
`);

// ── Schema migration: add 'hr' to role constraint and 'name' column if needed ─────────────
const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").get() as { sql: string } | undefined;
if (tableInfo && !tableInfo.sql.includes("'hr'")) {
  // Temporarily disable foreign keys to allow table reconstruction
  db.pragma('foreign_keys = OFF');
  db.exec(`
    CREATE TABLE users_v2 (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'project_manager', 'hr')),
      name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO users_v2 (id, email, password_hash, role, created_at)
      SELECT id, email, password_hash, role, created_at FROM users;
    DROP TABLE users;
    ALTER TABLE users_v2 RENAME TO users;
  `);
  db.pragma('foreign_keys = ON');
  console.log('Migration: users table updated to support hr role');
} else if (tableInfo && !tableInfo.sql.toLowerCase().includes('name text')) {
  // Add name column if missing (without migration needed since no constraint change)
  try { db.exec('ALTER TABLE users ADD COLUMN name TEXT'); } catch { /* already exists */ }
}

// ── Seed test users ───────────────────────────────────────────────────────────────────────
const SEED_USERS = [
  { id: 'user-admin-001', email: 'admin@talentmatch.com',  password: 'admin123', role: 'admin',           name: 'Admin System' },
  { id: 'user-pm-101',    email: 'pm1@talentmatch.com',    password: 'pm123',    role: 'project_manager', name: 'Ana Martínez' },
  { id: 'user-pm-002',    email: 'pm2@talentmatch.com',    password: 'pm456',    role: 'project_manager', name: 'Bruno Sosa' },
  { id: 'user-hr-001',    email: 'hr1@talentmatch.com',    password: 'hr123',    role: 'hr',              name: 'Carolina Díaz' },
  { id: 'user-hr-002',    email: 'hr2@talentmatch.com',    password: 'hr456',    role: 'hr',              name: 'Diego Ramírez' },
];

const insertUser = db.prepare('INSERT OR IGNORE INTO users (id, email, password_hash, role, name) VALUES (?, ?, ?, ?, ?)');
for (const u of SEED_USERS) {
  insertUser.run(u.id, u.email, hashSync(u.password, 10), u.role, u.name);
}

// Keep backward-compat alias so existing tokens/tests for pm@talentmatch.com still work
const oldPm = db.prepare('SELECT id FROM users WHERE email = ?').get('pm@talentmatch.com');
if (!oldPm) {
  db.prepare('INSERT OR IGNORE INTO users (id, email, password_hash, role, name) VALUES (?, ?, ?, ?, ?)').run(
    'user-pm-001', 'pm@talentmatch.com', hashSync('pm123', 10), 'project_manager', 'PM Legacy'
  );
}

console.log('Seed users: admin@talentmatch.com/admin123 | pm1@talentmatch.com/pm123 | pm2@talentmatch.com/pm456 | hr1@talentmatch.com/hr123 | hr2@talentmatch.com/hr456');

// ── Schema migration: add assigned_talent_id to positions if missing ──────────────────────
const positionsInfo = db.prepare("PRAGMA table_info(positions)").all() as { name: string }[];
const hasAssignedTalentId = positionsInfo.some(col => col.name === 'assigned_talent_id');
if (!hasAssignedTalentId) {
  try {
    db.exec('ALTER TABLE positions ADD COLUMN assigned_talent_id TEXT REFERENCES talents(id)');
    console.log('Migration: positions.assigned_talent_id column added');
  } catch { /* already exists */ }
}

export default db;

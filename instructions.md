# Talent Match — Copilot Instructions

## Project Overview

**Talent Match** is a web app that maintains an internal and external talent registry and uses AI (Claude Sonnet 4.6) to match candidates against open project positions.

Built for the Hackathon GenAI (NET TRIBE 2026) — team **WorGenAIs**.

---

## Architecture

```
worgenais/
├── frontend/                  # React + TypeScript + Vite + TailwindCSS
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # Route-level views
│   │   ├── services/          # HTTP clients (axios)
│   │   └── types/             # Shared TypeScript types
│   └── vite.config.ts
│
├── backend/                   # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── routes/            # Express routers
│   │   ├── services/          # Business logic
│   │   │   └── ai.service.ts  # Claude Sonnet integration
│   │   ├── db/                # SQLite schema + queries (better-sqlite3)
│   │   └── middleware/        # Auth (JWT), error handler
│   └── tsconfig.json
│
└── tests/                     # Playwright e2e tests (TypeScript)
```

---

## Data Models

```typescript
type Seniority = 'junior' | 'semi-senior' | 'senior' | 'lead' | 'principal';
type SkillLevel = 'basic' | 'intermediate' | 'advanced' | 'expert';
type TalentStatus = 'available' | 'assigned' | 'inactive';
type PositionStatus = 'open' | 'in-progress' | 'covered';

interface Skill {
  name: string;
  level: SkillLevel;
}

interface Talent {
  id: string;
  name: string;
  email: string;
  origin: 'internal' | 'external';
  role?: string;        // internal only
  seniority?: Seniority; // internal only
  source?: string;      // external only — e.g. "LinkedIn", "Referral"
  skills: Skill[];
  status: TalentStatus;
  createdAt: string;
}

interface Position {
  id: string;
  title: string;
  description: string;
  requiredSkills: Skill[];
  status: PositionStatus;
  projectManagerId: string;
  createdAt: string;
}

interface CandidateMatch {
  candidate: Talent;
  matchScore: number;        // 0–100
  coveredSkills: Skill[];
  missingSkills: Skill[];
  aiJustification: string;   // 2-3 sentence summary from GPT-4o
  risks: string[];           // identified risks
}
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/auth/login` | Login (returns JWT) |
| `GET` | `/api/talents` | List talents (`?origin=internal\|external`) |
| `POST` | `/api/talents` | Create talent |
| `PUT` | `/api/talents/:id` | Update talent |
| `DELETE` | `/api/talents/:id` | Delete talent |
| `POST` | `/api/talents/ingest` | AI ingestion from CV/LinkedIn text |
| `GET` | `/api/positions` | List positions |
| `POST` | `/api/positions` | Create position |
| `PUT` | `/api/positions/:id` | Update position |
| `DELETE` | `/api/positions/:id` | Delete position |
| `POST` | `/api/matches/:positionId` | Run AI match for a position |

### Request/Response conventions

- All dates as ISO 8601 strings
- Errors: `{ error: string; details?: string }`
- Paginated lists: `{ data: T[]; total: number }`
- Auth header: `Authorization: Bearer <token>`

---

## AI Integration — Azure AI Foundry (GPT-4o)

The AI match endpoint calls **GPT-4o** deployed in Azure AI Foundry via the Azure OpenAI SDK.

**Package:** `openai` (AzureOpenAI client)
**Deployment name:** `gpt-4o` (as named in Azure AI Foundry model catalog)
**Env vars:** `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_KEY`, `AZURE_OPENAI_DEPLOYMENT`

### Setup in Azure AI Foundry

1. Go to [ai.azure.com](https://ai.azure.com) → project `hackathongenai-worgenais`
2. **Model catalog** → search `gpt-4o` → **Deploy** (serverless endpoint)
3. Copy the **Endpoint URL** and **API Key** from the deployment details

### ai.service.ts pattern

```typescript
import { AzureOpenAI } from 'openai';

const client = new AzureOpenAI({
  endpoint: process.env.AZURE_OPENAI_ENDPOINT!,
  apiKey: process.env.AZURE_OPENAI_KEY!,
  apiVersion: '2024-10-21',
});

const DEPLOYMENT = process.env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o';

export async function matchCandidatesToPosition(
  position: Position,
  candidates: Array<{ candidate: InternalTalent | ExternalTalent; origin: 'internal' | 'external' }>
): Promise<CandidateMatch[]> {
  const response = await client.chat.completions.create({
    model: DEPLOYMENT,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: 'You are a talent matching assistant. Always respond with valid JSON.' },
      { role: 'user', content: buildMatchPrompt(position, candidates) },
    ],
  });

  const text = response.choices[0].message.content ?? '{}';
  return parseMatchResponse(text, candidates);
}
```

### Prompt structure

- System context: talent matcher role, JSON-only response
- Position details: title, description, required skills with levels
- Candidate list: name, skills, seniority (internal only)
- Ask: JSON object `{ matches: [...] }` with `id`, `origin`, `matchScore`, `coveredSkills`, `missingSkills`, `aiJustification`

### Structured output schema

```typescript
// Expected JSON shape from the model
interface MatchResponse {
  matches: Array<{
    id: string;
    origin: 'internal' | 'external';
    matchScore: number;        // 0-100
    coveredSkills: string[];
    missingSkills: string[];
    aiJustification: string;   // 2-sentence explanation
  }>;
}
```

---

## Database — SQLite (better-sqlite3)

Tables: `users`, `internal_talents`, `external_talents`, `positions`

Skills are stored as JSON strings in a `skills_json` column and parsed on read.

---

## Auth

- JWT with `jsonwebtoken`
- Roles: `admin`, `project_manager`
- Project managers can create positions and run matches
- Admins can manage talent registry

---

## Environment Variables

```env
# backend/.env
PORT=3001
JWT_SECRET=<random 32-char string>
AZURE_OPENAI_ENDPOINT=https://<your-resource>.openai.azure.com/
AZURE_OPENAI_KEY=<key from Azure AI Foundry deployment>
AZURE_OPENAI_DEPLOYMENT=gpt-4o
DB_PATH=./data/talent_match.db

# frontend/.env
VITE_API_URL=http://localhost:3001
```

---

## Dev Commands

```bash
# Backend
cd backend && npm install
npm run dev          # ts-node-dev, port 3001

# Frontend
cd frontend && npm install
npm run dev          # Vite, port 5173

# Tests
cd tests && npm install
npx playwright test  # e2e suite
```

---

## Coding Conventions

- TypeScript strict mode in all packages
- Async/await (no raw Promise chains)
- Express route handlers: thin — delegate to service layer
- No `any`; use proper types or `unknown` + type guards
- Error handling: `try/catch` in service layer, propagate via `next(err)` in routes
- Frontend: functional components + hooks only; no class components
- TailwindCSS utility classes — no custom CSS files unless strictly needed
- File naming: `kebab-case.ts` for files, `PascalCase` for React components

---

## Testing with Playwright

Test file: `tests/talent-match.spec.ts`

Cover the following scenarios:

1. **Login** — valid credentials → redirected to dashboard
2. **Create position** — fill form, submit, appears in list
3. **Add internal talent** — fill form with skills, submit, appears in list
4. **Run AI match** — click "Find Matches" on a position, match cards render with score
5. **View match details** — click a match card, justification text visible

Use `data-testid` attributes on key UI elements to target selectors.

---

## SDLC Stages Covered (Hackathon Rubric)

| Stage | Tool / Practice |
|-------|----------------|
| Analysis & Design | Copilot Ask mode, this `instructions.md`, Azure DevOps MCP for User Stories |
| Development | Copilot Plan & Agent modes, scaffold from this doc |
| Testing | Playwright MCP, `tests/` TypeScript specs |
| Embedded AI | GPT-4o via Azure AI Foundry (`openai` AzureOpenAI client) |

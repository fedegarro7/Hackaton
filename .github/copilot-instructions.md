# Talent Match — Copilot Instructions

> Custom instructions auto-cargadas por GitHub Copilot para este repositorio.
> Mantené este archivo actualizado: es la fuente de verdad del contexto del proyecto para la IA.

## Project Overview

**Talent Match** es una web app que mantiene un registro de talento (interno y externo)
y usa IA para matchear candidatos contra posiciones de proyecto abiertas, además de
asistir en todo el flujo de reclutamiento.

Construida para el **Hackathon GenAI (NET TRIBE 2026)** — equipo **WorGenAIs**.

**Modelo de IA:** `grok-4.3` servido vía **Azure AI Foundry** (endpoint OpenAI-compatible).

---

## Architecture

```
worgenais/
├── frontend/                 # React + TypeScript + Vite + TailwindCSS
│   ├── src/
│   │   ├── components/       # UI reutilizable (incluye chat/ChatWidget, talent/*)
│   │   ├── pages/            # Vistas por ruta
│   │   ├── services/         # Clientes HTTP (axios) + helpers de streaming (fetch)
│   │   ├── hooks/            # Hooks (useVoiceInput, useCurrentUser, ...)
│   │   └── data/             # Tipos de display (talentDesignData)
│   └── vite.config.ts
│
├── backend/                  # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── routes/           # Express routers
│   │   ├── services/
│   │   │   └── ai.service.ts # Integración grok-4.3 (Azure AI Foundry)
│   │   ├── db/               # SQLite (better-sqlite3) — schema.ts
│   │   ├── middleware/       # Auth (JWT)
│   │   └── types/            # Tipos compartidos del backend
│   └── tsconfig.json
│
├── tests/                    # Playwright e2e (TypeScript)
└── .vscode/mcp.json          # Servidores MCP: ado, figma, playwright
```

---

## AI Integration — Azure AI Foundry (grok-4.3)

El backend habla con grok-4.3 a través del **endpoint OpenAI-compatible** de Azure AI Foundry
(`/openai/v1`), usando el SDK `openai` con `baseURL` custom. Hay un flag `AI_PROVIDER` para
alternar entre Foundry y Azure OpenAI nativo.

```typescript
// backend/src/services/ai.service.ts
import OpenAI, { AzureOpenAI } from 'openai';

const isFoundry = process.env.AI_PROVIDER === 'foundry';

const client: OpenAI = isFoundry
  ? new OpenAI({
      baseURL: process.env.AZURE_FOUNDRY_ENDPOINT!, // .../openai/v1
      apiKey: process.env.AZURE_FOUNDRY_KEY!,
    })
  : new AzureOpenAI({
      endpoint: process.env.AZURE_OPENAI_ENDPOINT!,
      apiKey: process.env.AZURE_OPENAI_KEY!,
      apiVersion: '2024-10-21',
    });

const DEPLOYMENT = isFoundry
  ? (process.env.AZURE_FOUNDRY_DEPLOYMENT ?? 'grok-4.3')
  : (process.env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o');
```

**Convenciones de prompts:**
- Responder **siempre en español** y, salvo streaming, con **JSON válido** (`response_format: { type: 'json_object' }`).
- System prompt define el rol; user prompt incluye el contexto (posición, candidatos, etc.) y el esquema JSON esperado.
- Streaming (`stream: true`) solo para el asistente conversacional; el resto devuelve JSON estructurado.

**Funciones de `ai.service.ts`:**
| Función | Feature |
|---|---|
| `matchCandidatesToPosition` | AI Match (ranking con score, justificación, riesgos) |
| `ingestTalentFromText` | Ingesta de CV / perfil LinkedIn |
| `analyzeJobDescription` | Describir posición en lenguaje natural |
| `conversationalSearch` | Búsqueda conversacional de talento |
| `generatePoolInsights` | Insights estratégicos del pool |
| `detectBiasInDescription` | Detector de sesgo (Responsible AI) |
| `generateInterviewGuide` | Guía de preguntas para entrevista |
| `streamAssistantResponse` | Respuesta del asistente (streaming de tokens) |

---

## API Endpoints

| Method | Path | Descripción | IA |
|--------|------|-------------|:--:|
| `POST` | `/api/auth/login` | Login (devuelve JWT) | |
| `GET` | `/api/talents` | Listar (`?origin&status&seniority&skill&q`) | |
| `POST` | `/api/talents` | Crear talento | |
| `GET` | `/api/talents/:id` | Detalle | |
| `PUT` | `/api/talents/:id` | Actualizar | |
| `PATCH` | `/api/talents/:id/status` | Cambiar estado | |
| `DELETE` | `/api/talents/:id` | Eliminar | |
| `POST` | `/api/talents/ingest` | Extraer talento de texto de CV/LinkedIn | ✅ |
| `POST` | `/api/talents/:id/interview` | Guía de entrevista | ✅ |
| `GET` | `/api/positions` | Listar (`?status`) | |
| `POST` | `/api/positions` | Crear posición | |
| `GET` | `/api/positions/:id` | Detalle | |
| `PUT` | `/api/positions/:id` | Actualizar / cerrar | |
| `DELETE` | `/api/positions/:id` | Eliminar | |
| `POST` | `/api/positions/analyze` | Interpretar descripción en lenguaje natural | ✅ |
| `POST` | `/api/positions/check-bias` | Detectar sesgo en la descripción | ✅ |
| `POST` | `/api/matches/:positionId` | Ejecutar match de candidatos | ✅ |
| `POST` | `/api/matches/:positionId/select/:talentId` | Confirmar candidato → posición cubierta | |
| `POST` | `/api/search/conversational` | Búsqueda en lenguaje natural | ✅ |
| `POST` | `/api/search/assistant-stream` | Asistente con respuesta en streaming | ✅ |
| `GET` | `/api/dashboard/stats` | Contadores del pool y posiciones | |
| `GET` | `/api/dashboard/insights` | Insights estratégicos del pool | ✅ |
| `GET` | `/api/health` | Health check | |

**Convenciones:** fechas ISO 8601 · errores `{ error: string; details?: string }` ·
listas `{ data: T[]; total: number }` · auth `Authorization: Bearer <token>`.

---

## Data Models (backend — `backend/src/types`)

```typescript
type Seniority = 'junior' | 'semi-senior' | 'senior' | 'lead' | 'principal';
type SkillLevel = 'basic' | 'intermediate' | 'advanced' | 'expert';
type TalentStatus = 'available' | 'assigned' | 'inactive';
type PositionStatus = 'open' | 'in-progress' | 'covered';

interface Skill { name: string; level: SkillLevel; }

interface Talent {
  id: string; name: string; email: string;
  origin: 'internal' | 'external';
  role?: string; seniority?: Seniority; source?: string;
  skills: Skill[]; status: TalentStatus; summary?: string; createdAt: string;
}

interface Position {
  id: string; title: string; description: string;
  requiredSkills: Skill[]; status: PositionStatus;
  projectManagerId: string; createdAt: string;
}

interface CandidateMatch {
  candidate: Talent; matchScore: number; // 0–100
  coveredSkills: Skill[]; missingSkills: Skill[];
  aiJustification: string; risks: string[];
}
```

**Mapeo de tipos:** el backend usa valores en inglés/minúscula; el frontend muestra
valores en español (Seniority `'Junior'|'Semi-Senior'|'Senior'|'Tech Lead'`, status
`'Disponible'|'Asignado'|'Inactivo'`, etc.). La conversión vive en `frontend/src/services/*.service.ts`.

---

## Database — SQLite (better-sqlite3)

Tablas: `users`, `talents`, `positions`. Las skills se guardan como JSON string en
`skills_json` (talents) y `required_skills_json` (positions), y se parsean al leer.
Schema en `backend/src/db/schema.ts`.

---

## Auth

JWT (`jsonwebtoken`). Todas las rutas `/api/*` excepto `/login` y `/health` requieren
`Authorization: Bearer <token>`. El usuario tiene un `role` (p. ej. `admin`); algunas
acciones de UI (editar/eliminar) son solo para admin. Usuario demo: `admin@talentmatch.com`.

---

## Environment Variables

```env
# backend/.env
PORT=3001
JWT_SECRET=<random string>
AI_PROVIDER=foundry
AZURE_FOUNDRY_ENDPOINT=https://<resource>.services.ai.azure.com/openai/v1
AZURE_FOUNDRY_KEY=<key del deployment grok-4.3>
AZURE_FOUNDRY_DEPLOYMENT=grok-4.3
DB_PATH=./data/talent_match.db
FRONTEND_URL=http://localhost:5173

# frontend/.env (opcional)
VITE_API_URL=http://localhost:3001
```

> No commitear claves reales fuera de `.env`. Acá solo se documentan los **nombres** de las variables.

---

## Dev Commands

```bash
cd backend  && npm install && npm run dev   # ts-node-dev, puerto 3001
cd frontend && npm install && npm run dev   # Vite, puerto 5173
cd tests    && npm install && npx playwright test   # e2e
```

---

## Coding Conventions

- TypeScript strict en todos los paquetes. Sin `any` (usar tipos o `unknown` + type guards).
- `async/await`, no cadenas de Promises crudas.
- Backend: route handlers finos → delegar al service layer. `try/catch` en services.
- Frontend: solo componentes funcionales + hooks. TailwindCSS (sin CSS custom salvo necesario).
- Naming: `kebab-case.ts` para archivos, `PascalCase` para componentes React.
- Texto de usuario y respuestas de IA **en español**.

---

## Testing — Playwright (`tests/`)

Specs e2e que corren contra la app real (no mocks):
- `talent-match.spec.ts`, `verify-us02-us05.spec.ts` — login, CRUD de talento/posición.
- `us-dashboard-stats.spec.ts` — contadores del dashboard.
- `us217-filter-talent.spec.ts` — filtros del pool.
- `verify-jury-features.spec.ts` — voz, insights, sesgo, streaming.
- `main-features.spec.ts` — AI Match, confirmar candidato, describir posición IA, ingesta CV, guía de entrevista, editar posición/estado.

Pautas: usar `data-testid` donde exista; las features con IA usan timeouts ~90s
(grok-4.3 tiene time-to-first-token variable); los tests son **no destructivos**
(cancelan antes de mutar datos de la demo).

---

## MCP Servers (`.vscode/mcp.json`)

- **ado** (`@azure-devops/mcp`) — backlog de User Stories, branches, PRs, work items.
- **figma** (`figma-developer-mcp`) — diseño → código (design tokens).
- **playwright** (`@playwright/mcp`) — automatización de navegador para verificación.

---

## SDLC Stages con IA (rúbrica del hackathon)

| Etapa | Tool / Práctica |
|-------|-----------------|
| Análisis y Diseño | Copilot **Ask**, este `copilot-instructions.md`, **Azure DevOps MCP** para User Stories |
| Desarrollo | Copilot **Plan** y **Agent**, **Figma MCP** para diseño → código |
| Testing | **Playwright MCP** + specs en `tests/` |
| IA embebida | **grok-4.3** vía Azure AI Foundry — 9 features (match, búsqueda, voz, ingesta CV, describir posición, guía de entrevista, insights, detector de sesgo, streaming) |

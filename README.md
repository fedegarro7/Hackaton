# Talent Match

Web app de matching de talento con IA — **Equipo WorGenAIs · Hackathon GenAI 2026**

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React + TypeScript + Vite + TailwindCSS |
| Backend | Node.js + Express + TypeScript |
| Base de datos | SQLite (better-sqlite3) |
| Auth | JWT |
| IA | Azure AI Foundry · GPT-4o |
| Tests | Playwright |

## Requisitos previos

- Node.js 20+
- Cuenta en Azure AI Foundry con GPT-4o desplegado

## Setup

### Backend

```bash
cd backend
cp .env.example .env
# Completar AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_KEY y JWT_SECRET en .env
npm install
npm run dev
```

Usuarios seed:
- `admin@talentmatch.com` / `admin123`
- `pm@talentmatch.com` / `pm123`

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Tests

```bash
cd tests
npm install
npx playwright install chromium
npx playwright test
```

## Estructura

```
worgenais/
├── frontend/        # React + Vite
├── backend/         # Express + SQLite
│   └── src/
│       ├── routes/
│       ├── services/ai.service.ts
│       ├── db/schema.ts
│       └── middleware/
└── tests/           # Playwright e2e
```

## Funcionalidades IA (Azure AI Foundry · GPT-4o)

- **Talent Ingestion**: extracción automática de skills desde CV/LinkedIn
- **Job Understanding**: descripción en lenguaje natural → skills requeridas estructuradas
- **AI Matching**: ranking de candidatos con score, justificación y riesgos
- **Conversational Search**: búsqueda de talento en lenguaje natural

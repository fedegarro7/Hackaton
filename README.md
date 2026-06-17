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

### Usuarios y roles

La aplicación maneja tres roles:

| Rol | Permisos |
|-----|----------|
| `admin` | Acceso total a todas las funcionalidades (posiciones y talento) |
| `project_manager` | Crea y gestiona sus propias posiciones. No puede crear ni editar talento |
| `hr` | Crea y gestiona el pool de talento. No puede crear ni editar posiciones |

**Usuarios seed (creados automáticamente al iniciar el backend):**

| Email | Contraseña | Rol | Nombre |
|-------|-----------|-----|--------|
| `admin@talentmatch.com` | `admin123` | admin | Admin System |
| `pm1@talentmatch.com` | `pm123` | project_manager | Ana Martínez |
| `pm2@talentmatch.com` | `pm456` | project_manager | Bruno Sosa |
| `hr1@talentmatch.com` | `hr123` | hr | Carolina Díaz |
| `hr2@talentmatch.com` | `hr456` | hr | Diego Ramírez |
| `pm@talentmatch.com` | `pm123` | project_manager | PM Legacy _(compatibilidad con tests)_ |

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

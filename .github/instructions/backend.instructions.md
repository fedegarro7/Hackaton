---
applyTo: "backend/**"
---

# Backend — Talent Match

Stack: **Node.js + Express + TypeScript**, **SQLite (better-sqlite3)**, auth **JWT**.

## Convenciones

- Route handlers **finos**: validan input y delegan a la capa de `services/`.
- `try/catch` en services; en routes devolver errores como `{ error, details? }`.
- TypeScript strict, sin `any` (usar `unknown` + type guards o tipos de `src/types`).
- Listas: `{ data: T[]; total: number }`. Fechas ISO 8601. Auth: `Authorization: Bearer <token>`.
- Toda ruta `/api/*` (excepto `/auth/login` y `/health`) usa el middleware `authenticate`.

## Base de datos

- Tablas: `users`, `talents`, `positions` (`src/db/schema.ts`).
- Skills como JSON string en `skills_json` / `required_skills_json`; parsear al leer.

## IA — grok-4.3 vía Azure AI Foundry

- Toda la lógica de IA vive en `src/services/ai.service.ts`.
- Cliente: SDK `openai` con `baseURL` al endpoint `/openai/v1` de Foundry (flag `AI_PROVIDER=foundry`).
- Prompts **en español**; salvo streaming, pedir **JSON válido** (`response_format: { type: 'json_object' }`).
- Al agregar una feature de IA: función nueva en `ai.service.ts` + endpoint que la expone.
- **No** hardcodear claves: usar `process.env.AZURE_FOUNDRY_*`.

## Patrón de endpoint de IA

```typescript
router.post('/algo', authenticate, async (req, res) => {
  const { input } = req.body as { input: string };
  if (!input) { res.status(400).json({ error: 'input is required' }); return; }
  try {
    res.json(await algunaFuncionIA(input));
  } catch (err) {
    res.status(500).json({ error: 'AI <feature> failed', details: (err as Error).message });
  }
});
```

---
mode: agent
description: Implementa una feature/User Story end-to-end (backend + frontend + test) siguiendo las convenciones de Talent Match.
---

# Skill: Nueva feature end-to-end

Implementá la feature descrita por el usuario siguiendo el flujo del proyecto.

## Pasos

1. **Plan**: identificá qué capas toca (endpoint backend, service de IA si aplica,
   service frontend, componente/página, test) y proponé el approach antes de codear.
2. **Backend** (si aplica): endpoint fino en `routes/` que delega a `services/`. Si usa IA,
   función nueva en `ai.service.ts` (prompt en español, JSON válido).
3. **Frontend**: método en el `*.service.ts` correspondiente (con mapeo ES/EN) + UI con
   Tailwind y el acento violeta de marca. Estados de carga/empty/error.
4. **Test**: agregá o extendé un spec en `tests/` (Playwright). Usá `data-testid` para
   selectores estables. Para features con IA usá timeout ~90s y hacé el test **no destructivo**.
5. **Verificá** corriendo la app real (no solo typecheck): backend `npm run dev`,
   frontend `npm run dev`, y el spec con `npx playwright test`.

## Reglas

- Respetá `.github/copilot-instructions.md` y las instructions por path.
- Texto de usuario y respuestas de IA en español.
- No hardcodear secretos; usar variables de entorno.
- Al terminar: feature branch + PR a `main` (nunca pushear directo a main).

---
mode: agent
description: Escribe y corre un test e2e de Playwright para una feature de Talent Match.
---

# Skill: Test e2e (Playwright)

Generá un spec de Playwright para la feature indicada y verificá que pasa.

## Pautas

- Archivo en `tests/*.spec.ts`. Reusá el helper de login (admin@talentmatch.com / admin123).
- Targeteá por `data-testid` o roles/labels accesibles; evitá selectores frágiles.
- **No destructivo**: si la acción mutaría datos (guardar, confirmar asignación, cubrir
  posición), llegá hasta el punto de verificación y luego **cancelá**.
- Features con IA (match, ingesta, insights, sesgo, guía, streaming): timeout ~90s por el
  time-to-first-token variable de grok-4.3.
- Corré el spec con `npx playwright test <archivo>` y confirmá que está en verde antes de cerrar.

## Rutas útiles

- `/login`, `/`, `/talent`, `/talent/:id`, `/positions`, `/positions/:id`,
  `/positions/:id/match`, `/ai-journey`.

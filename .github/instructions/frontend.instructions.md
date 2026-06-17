---
applyTo: "frontend/**"
---

# Frontend — Talent Match

Stack: **React + TypeScript + Vite + TailwindCSS**. Cliente HTTP: **axios** (`src/services/api.ts`).

## Convenciones

- Solo **componentes funcionales + hooks**. Nada de class components.
- **TailwindCSS** para estilos; evitar CSS custom salvo que sea imprescindible.
- Acento de marca violeta: `linear-gradient(135deg, #6D5AE6, #8B73FF)`.
- TypeScript strict, sin `any`. Tipar props con `interface`/`type`.
- Iconos: `lucide-react`.

## Capa de servicios (mapeo ES/EN)

El backend usa valores en inglés/minúscula; la UI muestra **español**. La conversión
vive en `src/services/*.service.ts` (ej: `seniorityToFront`, `statusToBack`). Al agregar
campos, actualizá el mapeo en el service correspondiente — **no** disperses la conversión
en los componentes.

- Tipos de display en `src/data/talentDesignData`.
- Seniority UI: `'Junior' | 'Semi-Senior' | 'Senior' | 'Tech Lead'`.
- Estado talento UI: `'Disponible' | 'Asignado' | 'Inactivo'`.

## IA en el frontend

- Llamadas IA normales → vía `api` (axios) al endpoint correspondiente.
- **Streaming** (asistente) → `fetch` nativo leyendo `response.body` (axios no streamea bien
  en browser). Ver `streamAssistant` en `search.service.ts`.
- Mostrar siempre estado de carga; para IA con latencia variable usar el indicador
  "grok-4.3 está pensando…".

## Testing

Agregá `data-testid` en elementos clave nuevos para que los specs de Playwright (`tests/`)
puedan targetearlos de forma estable.

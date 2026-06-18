import { useEffect, useRef, useState } from 'react';
import { useNavigate, type NavigateFunction } from 'react-router-dom';
import { X, Mic, Pause, Play, ChevronLeft, ChevronRight, UserCheck } from 'lucide-react';
import { fetchPositions } from '../../services/position.service';
import { fetchTalents } from '../../services/talent.service';

// ─── Types ───────────────────────────────────────────────────────────────────

interface StepCtx {
  navigate: NavigateFunction;
  signal: AbortSignal;
}

interface DemoStep {
  id: string;
  label: string;
  /** Text that will be spoken via TTS */
  narration: string;
  /** If provided, navigate here before running preAction */
  route?: string;
  /** Runs right after navigation, before speaking */
  preAction?: (ctx: StepCtx) => Promise<void>;
  /** Runs after narration finishes */
  postAction?: (ctx: StepCtx) => Promise<void>;
  /** If set, demo pauses and shows this message until user clicks "Continuar" */
  waitForUser?: string;
  /** Extra pause at the very end of the step (ms) */
  pauseAfter?: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function abortableDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('abort', 'AbortError')); return; }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('abort', 'AbortError'));
    }, { once: true });
  });
}

function speakText(text: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('abort', 'AbortError')); return; }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'es-AR';
    utter.rate = 0.92;
    utter.pitch = 1.05;
    utter.volume = 1;

    let settled = false;
    let resumeInterval: ReturnType<typeof setInterval> | null = null;
    function settle(err?: DOMException) {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      if (resumeInterval !== null) { clearInterval(resumeInterval); resumeInterval = null; }
      signal.removeEventListener('abort', onAbort);
      if (err) reject(err); else resolve();
    }

    const watchdog = setTimeout(() => settle(), Math.max(20000, text.length * 200));
    const onAbort = () => {
      window.speechSynthesis.cancel();
      settle(new DOMException('abort', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });

    // Chrome pauses SpeechSynthesis after ~15 s; resume it periodically to prevent early cut-off
    resumeInterval = setInterval(() => {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    }, 5000);

    utter.onend = () => settle();
    utter.onerror = (e) => {
      const err = (e as SpeechSynthesisErrorEvent).error;
      if (err === 'interrupted' || err === 'canceled') { settle(); return; }
      settle();
    };

    function doSpeak() {
      const voices = window.speechSynthesis.getVoices();
      const v = voices.find(v => v.lang === 'es-AR')
        ?? voices.find(v => v.lang === 'es-ES')
        ?? voices.find(v => v.lang.startsWith('es'))
        ?? null;
      if (v) utter.voice = v;
      window.speechSynthesis.speak(utter);
    }

    if (window.speechSynthesis.getVoices().length > 0) {
      doSpeak();
    } else {
      let fired = false;
      window.speechSynthesis.addEventListener('voiceschanged', () => { fired = true; doSpeak(); }, { once: true });
      setTimeout(() => { if (!fired && !settled) doSpeak(); }, 1000);
    }
  });
}

// ─── DOM helpers ───────────────────────────────────────────────────────────────

/** Fill a React-controlled input or textarea by triggering native setter + synthetic events. */
function fillReactInput(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

/** Polls document.body.textContent until any of the needle strings appears (case-insensitive). */
async function waitForBodyText(needles: string[], signal: AbortSignal, timeout = 60000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeout && !signal.aborted) {
    // Use textContent (ignores CSS text-transform) and compare case-insensitively
    const body = (document.body.textContent ?? '').toLowerCase();
    if (needles.some(n => body.includes(n.toLowerCase()))) return;
    await abortableDelay(600, signal);
  }
}

// ─── Demo Script ─────────────────────────────────────────────────────────────

const POSITION_DESC =
  'Necesito un senior backend developer con experiencia en Node.js, TypeScript y AWS para liderar el equipo de plataforma. Experiencia en arquitecturas de microservicios, CI/CD con GitHub Actions y manejo de bases de datos SQL y NoSQL. Es un rol de liderazgo técnico.';

const DEMO_STEPS: DemoStep[] = [
  // ══════════════════ AI JOURNEY ══════════════════
  {
    id: 'intro',
    label: 'Bienvenida',
    route: '/ai-journey',
    narration:
      'Hola a todos! Yo soy Mach Mai Talent: una plataforma de gestión de talento potenciada por inteligencia artificial, construida durante el jacatón GenAI 2026. Los miembros humanos del equipo Wor Gen Ei Ais son un poco tímidos, así que soy yo quien los va a presentar hoy. Les voy a mostrar cómo usamos IA en todo el ciclo de desarrollo, y después les mostramos la app en acción.',
    preAction: async (ctx) => {
      await abortableDelay(500, ctx.signal);
      document.getElementById('journey-section-0')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    pauseAfter: 600,
  },
  {
    id: 'copilot-ask',
    label: 'Copilot Ask',
    route: '/ai-journey',
    narration:
      'Arrancamos con Copailot en modo Ask. Lo usamos para entender el código base, revisar la arquitectura y resolver dudas técnicas sin modificar nada. Es como tener un colega disponible las veinticuatro horas para hacer preguntas.',
    preAction: async (ctx) => {
      document.getElementById('journey-section-0')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await abortableDelay(600, ctx.signal);
    },
    pauseAfter: 500,
  },
  {
    id: 'copilot-plan',
    label: 'Copilot Plan',
    route: '/ai-journey',
    narration:
      'Con modo Plan, definimos los pasos antes de ponernos a codear. Cada feature la planificamos con Copailot: qué hacer, cómo encararlo y cómo evitar rompernos la cabeza con conflictos de merge.',
    preAction: async (ctx) => {
      document.getElementById('journey-section-1')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await abortableDelay(600, ctx.signal);
    },
    pauseAfter: 500,
  },
  {
    id: 'copilot-agent',
    label: 'Copilot Agent',
    route: '/ai-journey',
    narration:
      'Y acá lo más copado: modo Agent. Copailot crea archivos, edita código, ejecuta comandos y resuelve conflictos de forma autónoma bajo nuestra supervisión. Prácticamente el developer más productivo del equipo, y sin horas extra.',
    preAction: async (ctx) => {
      document.getElementById('journey-section-2')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await abortableDelay(600, ctx.signal);
    },
    pauseAfter: 500,
  },
  {
    id: 'design-devops',
    label: 'Figma + DevOps',
    route: '/ai-journey',
    narration:
      'Para el diseño, Figma con su MCP integrado en Copailot. El agente lee el diseño y porta los componentes a React directamente. El backlog lo generamos con el MCP de Ayur DevOps: hiuser estoris con criterios de aceptación, todo desde el editor sin salir del IDE.',
    preAction: async (ctx) => {
      document.getElementById('journey-section-3')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await abortableDelay(600, ctx.signal);
    },
    pauseAfter: 500,
  },
  {
    id: 'testing',
    label: 'Testing Playwright',
    route: '/ai-journey',
    narration:
      'Los tests end-to-end los generamos y ejecutamos con el MCP de PleiRait. Cubren todos los flujos principales de la aplicación, incluyendo las features de IA con timeouts generosos para que grok-4.3 tenga tiempo de responder.',
    preAction: async (ctx) => {
      document.getElementById('journey-section-6')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await abortableDelay(600, ctx.signal);
    },
    pauseAfter: 500,
  },
  {
    id: 'embedded-ai',
    label: 'IA Embebida',
    route: '/ai-journey',
    narration:
      'Y el broche de oro: la IA embebida en el producto. Usamos Ayur AI Foundry con el modelo grok-4.3 para ocho features inteligentes en runtime: matching de candidatos, ingesta de CVs, análisis de posiciones, búsqueda conversacional, detector de sesgo, guía de entrevista, insights estratégicos, y un asistente con streaming de tokens.',
    preAction: async (ctx) => {
      document.getElementById('journey-section-7')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      await abortableDelay(600, ctx.signal);
    },
    pauseAfter: 1000,
  },
  // ══════════════════ TRANSICIÓN ══════════════════
  {
    id: 'transition',
    label: 'A la app!',
    route: '/ai-journey',
    narration:
      'Pero bueno, yo sé que eso es muy técnico. Ustedes vinieron a ver la app en acción, no a escuchar hablar de herramientas de desarrollo. ¡Vamos a lo que importa!',
    pauseAfter: 600,
  },
  // ══════════════════ APP DEMO ══════════════════
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: '/',
    narration:
      'Este es el Dashbor: un resumen rápido de cuántos talentos disponibles hay y cuántas posiciones están abiertas. Ven ese botón de "Generar insights"? Lo vamos a clickear ahora para que la IA analice el pool completo y nos dé recomendaciones estratégicas en tiempo real.',
    preAction: async (ctx) => {
      await abortableDelay(1800, ctx.signal);
      const btn = document.querySelector<HTMLButtonElement>('[data-demo-action="generate-insights"]');
      btn?.click();
    },
    postAction: async (ctx) => {
      // Wait for grok-4.3 to return insights before continuing
      await waitForBodyText(['Recomendaciones', 'Gaps de skills'], ctx.signal, 90000);
      // Scroll to make the insights content visible
      await abortableDelay(400, ctx.signal);
      window.scrollBy({ top: 320, behavior: 'smooth' });
      await abortableDelay(800, ctx.signal);
    },
    pauseAfter: 400,
  },
  {
    id: 'dashboard-insights',
    label: 'Insights IA',
    route: '/',
    narration:
      'Como ven, grok-4.3 analizó el pool completo y nos está dando insights estratégicos: qué skills escasean, qué riesgos existen, y qué acciones recomienda tomar. Un análisis que de otra forma llevaría horas, disponible en segundos.',
    pauseAfter: 1000,
  },
  {
    id: 'talent',
    label: 'Pool de Talento',
    route: '/talent',
    narration:
      'Este es el pool de talento. Tenemos perfiles internos y externos con filtros por skills, seniority, origen y disponibilidad. Pero lo más poderoso está justo abajo: la búsqueda en lenguaje natural.',
    preAction: async (ctx) => {
      // Ensure we always start this page from the top regardless of prior scroll position
      window.scrollTo({ top: 0 });
      await abortableDelay(200, ctx.signal);
    },
    pauseAfter: 600,
  },
  {
    id: 'ai-search',
    label: 'Búsqueda IA',
    narration:
      'La búsqueda con IA es una de las features más potentes. Ingresé en lenguaje natural: "senior developer React disponible con experiencia en cloud y AWS", y la IA está analizando todo el pool para rankear los candidatos más relevantes con una justificación personalizada. Mucho más flexible que cualquier filtro tradicional.',
    preAction: async (ctx) => {
      await abortableDelay(800, ctx.signal);
      // Find the AI search input by its placeholder text
      const input = document.querySelector<HTMLInputElement>('input[placeholder*="senior Java"], input[placeholder*="perfiles similares"]');
      if (!input) return;
      fillReactInput(input, 'senior developer React disponible con experiencia en cloud y AWS');
      await abortableDelay(300, ctx.signal);
      // Submit by pressing Enter (onKeyDown handler in TalentPage)
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    },
    postAction: async (ctx) => {
      // Wait for results or empty-state message
      await waitForBodyText(['resultados IA', 'No se encontraron'], ctx.signal, 30000);
      await abortableDelay(1500, ctx.signal);
    },
    pauseAfter: 600,
  },
  {
    id: 'cv-upload',
    label: 'Ingesta de CV',
    route: '/talent',
    narration:
      'Bueno, acá vamos a usar una feature que me parece muy buena: la ingesta de CV con IA. Abí el formulario, y necesito pedirte un favor a vos. Si tenés a mano cualquier CV, adjuntalo. En cuanto lo cargás, yo me encargo del resto.',
    preAction: async (ctx) => {
      window.scrollTo({ top: 0 });
      await abortableDelay(1000, ctx.signal);
      // Click the "Agregar talento" button to open the panel
      const addBtn = document.querySelector<HTMLButtonElement>('[data-demo-action="add-talent"]');
      addBtn?.click();
      // Wait for the CV textarea to appear in the panel
      const start = Date.now();
      while (Date.now() - start < 8000 && !ctx.signal.aborted) {
        if (document.querySelector('textarea[placeholder*="Pegá aquí el CV"]')) break;
        await abortableDelay(300, ctx.signal);
      }
    },
    postAction: async (ctx) => {
      // Wait until the user pastes CV text so "Extraer con IA" becomes enabled
      const deadline = Date.now() + 180000; // up to 3 minutes
      while (Date.now() < deadline && !ctx.signal.aborted) {
        const extractBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
          .find(b => b.textContent?.includes('Extraer con IA'));
        if (extractBtn && !extractBtn.disabled) break;
        await abortableDelay(600, ctx.signal);
      }
      if (ctx.signal.aborted) return;
      // Thank the user naturally before handing off to the AI
      await speakText('¡Geniál, gracias! Ahora le dejo el trabajo a grok-4.3…', ctx.signal);
      if (ctx.signal.aborted) return;
      // Click "Extraer con IA"
      const extractBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
        .find(b => b.textContent?.includes('Extraer con IA'));
      extractBtn?.click();
      // Wait for AI to fill the name field
      const start = Date.now();
      while (Date.now() - start < 60000 && !ctx.signal.aborted) {
        const nameInput = document.querySelector<HTMLInputElement>('input[placeholder="Ana García"]');
        if (nameInput && nameInput.value.trim().length > 0) break;
        await abortableDelay(600, ctx.signal);
      }
      await abortableDelay(800, ctx.signal);
    },
    pauseAfter: 400,
  },
  {
    id: 'cv-thanks',
    label: 'Perfil completado',
    narration:
      '¡Y listo! La IA leyó el CV y completó automáticamente el nombre, el rol, el seniority y las skills. Sin tipear ni un solo campo. Así de simple. Cerremos el formulario y seguimos.',
    postAction: async (ctx) => {
      await abortableDelay(2000, ctx.signal);
      const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
      const cancel = btns.find(b => b.textContent?.trim() === 'Cancelar');
      cancel?.click();
    },
    pauseAfter: 600,
  },
  {
    id: 'positions',
    label: 'Posiciones',
    route: '/positions',
    narration:
      'Estas son las posiciones abiertas de la organización. Cada una tiene sus skills requeridas y puede estar en distintos estados: abierta, en proceso o cubierta. Vamos a crear una nueva usando IA para describir el rol.',
    pauseAfter: 600,
  },
  {
    id: 'new-position',
    label: 'Posición con IA',
    narration:
      'Ahora creamos una nueva posición. Describí el rol en lenguaje natural y la IA extrae el título, la descripción formal y las skills requeridas automáticamente. Ya lo está procesando grok-4.3 mientras hablo.',
    preAction: async (ctx) => {
      await abortableDelay(600, ctx.signal);
      // Open the form panel
      const newBtn = document.querySelector<HTMLButtonElement>('[data-demo-action="new-position"]');
      newBtn?.click();
      // Wait for the AI text textarea to appear in the form panel
      const start = Date.now();
      let aiTextarea: HTMLTextAreaElement | null = null;
      while (Date.now() - start < 8000 && !ctx.signal.aborted) {
        aiTextarea = document.querySelector<HTMLTextAreaElement>('textarea[placeholder*="Necesito un senior"]');
        if (aiTextarea) break;
        await abortableDelay(300, ctx.signal);
      }
      if (!aiTextarea || ctx.signal.aborted) return;
      await abortableDelay(300, ctx.signal);
      // Fill the AI text textarea
      fillReactInput(aiTextarea, POSITION_DESC);
      await abortableDelay(400, ctx.signal);
      // Click "Analizar con IA"
      const analyzeBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
        .find(b => b.textContent?.includes('Analizar con IA'));
      analyzeBtn?.click();
    },
    postAction: async (ctx) => {
      // Wait for the title field to be populated by the AI
      const start = Date.now();
      while (Date.now() - start < 60000 && !ctx.signal.aborted) {
        const titleInput = document.querySelector<HTMLInputElement>('input[placeholder*="Senior React Developer"]');
        if (titleInput && titleInput.value.trim().length > 0) break;
        await abortableDelay(500, ctx.signal);
      }
      await abortableDelay(1500, ctx.signal);
    },
    pauseAfter: 600,
  },
  {
    id: 'bias-check',
    label: 'Detector de sesgo',
    narration:
      'Y esto es Responsible AI en acción. Hay un detector de sesgo que analiza la descripción para identificar lenguaje que pueda generar baias en el proceso de reclutamiento, y sugiere reescrituras más inclusivas. Vamos a correrlo.',
    preAction: async (ctx) => {
      // Wait for the position description to be filled by the prior AI analysis
      const start = Date.now();
      while (Date.now() - start < 30000 && !ctx.signal.aborted) {
        const ta = document.querySelector<HTMLTextAreaElement>('[data-demo-id="position-description"]');
        if (ta && ta.value.trim().length > 20) break;
        await abortableDelay(500, ctx.signal);
      }
      if (ctx.signal.aborted) return;
      await abortableDelay(400, ctx.signal);
      const biasBtn = document.querySelector<HTMLButtonElement>('[data-demo-action="bias-check"]');
      biasBtn?.click();
    },
    postAction: async (ctx) => {
      await abortableDelay(9000, ctx.signal); // show bias results
      if (ctx.signal.aborted) return;
      const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
      const cancel = btns.find(b => b.textContent?.trim() === 'Cancelar');
      cancel?.click();
    },
    pauseAfter: 600,
  },
  {
    id: 'match',
    label: 'AI Match',
    narration:
      'Y ahora la feature estrella: el AI Match. La IA rankea todos los candidatos del pool contra los requisitos de la posición, con un score de compatibilidad, las skills cubiertas, las que faltan, y una justificación detallada del modelo. Lo vemos en vivo.',
    preAction: async (ctx) => {
      try {
        const positions = await fetchPositions();
        if (ctx.signal.aborted) return;
        const first = positions.find(p => p.status === 'Abierta');
        if (first) {
          ctx.navigate(`/positions/${first.id}/match`, { state: { autoSearch: true } });
        }
      } catch {
        // fail silently — demo is resilient
      }
    },
    postAction: async (ctx) => {
      // Wait for match results (or empty-state) before narrating about them
      await waitForBodyText(['Candidatos recomendados', 'No hay candidatos disponibles'], ctx.signal, 90000);
      await abortableDelay(1000, ctx.signal);
    },
    pauseAfter: 500,
  },
  {
    id: 'match-results',
    label: 'Resultados Match',
    narration:
      'Mirá los resultados: cada candidato tiene su score de compatibilidad, las skills que cubren, las que les faltan, y la justificación del modelo. El PM puede seleccionar al mejor candidato con un click, y la posición queda cubierta automáticamente.',
    preAction: async (ctx) => {
      // Scroll down a bit to reveal more candidate cards
      await abortableDelay(500, ctx.signal);
      window.scrollBy({ top: 380, behavior: 'smooth' });
    },
    pauseAfter: 1200,
  },
  {
    id: 'interview',
    label: 'Guía de Entrevista',
    narration:
      'Para cerrar, la guía de entrevista personalizada. La IA genera preguntas técnicas y de comportamiento adaptadas al perfil del candidato. Una guía lista para el recruiter en segundos, sin tener que pensar en cada pregunta desde cero.',
    preAction: async (ctx) => {
      try {
        const talents = await fetchTalents();
        if (ctx.signal.aborted) return;
        const first = talents.find(t => t.status === 'Disponible') ?? talents[0];
        if (first) {
          ctx.navigate(`/talent/${first.id}?interview=1`);
        }
      } catch {
        // fail silently
      }
    },
    pauseAfter: 4000,
  },
  {
    id: 'end',
    label: '¡Gracias!',
    route: '/ai-journey',
    narration:
      'Y eso es todo.  Mach Mai Talent: gestión de talento potenciada por IA en cada etapa del ciclo, desde la planificación con Copailot hasta el producto final en producción. Somos el equipo Wor Gen Ei Ais. ¡Muchas gracias a todos!',
    preAction: async (ctx) => {
      await abortableDelay(600, ctx.signal);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    pauseAfter: 1500,
  },
];

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
  onStop: () => void;
}

export default function DemoPlayer({ onStop }: Props) {
  const navigate = useNavigate();

  const [stepIndex, setStepIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [waitingForUser, setWaitingForUser] = useState<string | null>(null);

  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;

  const abortRef = useRef<AbortController | null>(null);
  const continueRef = useRef<(() => void) | null>(null);

  // ── Controls ─────────────────────────────────────────────────────────────

  const jumpToStep = (idx: number) => {
    const target = Math.max(0, Math.min(idx, DEMO_STEPS.length - 1));
    window.speechSynthesis.cancel();
    abortRef.current?.abort();
    continueRef.current = null;
    setWaitingForUser(null);
    setSpeaking(false);
    setPaused(false);
    setFinished(false);
    setStepIndex(target);
  };

  const handlePauseResume = () => {
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const handleContinue = () => {
    continueRef.current?.();
    continueRef.current = null;
    setWaitingForUser(null);
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    abortRef.current?.abort();
    onStopRef.current();
  };

  // ── Auto-close when finished ──────────────────────────────────────────────
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => onStopRef.current(), 2500);
    return () => clearTimeout(t);
  }, [finished]);

  // ── Main step runner ──────────────────────────────────────────────────────
  useEffect(() => {
    const abort = new AbortController();
    abortRef.current = abort;
    const { signal } = abort;

    const step = DEMO_STEPS[stepIndex];
    if (!step) { setFinished(true); return; }

    (async () => {
      try {
        // 1. Navigate
        if (step.route) {
          navigateRef.current(step.route);
          await abortableDelay(1000, signal);
        }
        if (signal.aborted) return;

        // 2. Pre-action
        if (step.preAction) {
          await step.preAction({ navigate: navigateRef.current, signal });
        }
        if (signal.aborted) return;

        // 3. Narration
        setSpeaking(true);
        try {
          await speakText(step.narration, signal);
        } finally {
          setSpeaking(false);
        }
        if (signal.aborted) return;

        // 4. Post-action
        if (step.postAction) {
          await step.postAction({ navigate: navigateRef.current, signal });
        }
        if (signal.aborted) return;

        // 5. Wait for user
        if (step.waitForUser) {
          setWaitingForUser(step.waitForUser);
          await new Promise<void>((resolve, reject) => {
            continueRef.current = resolve;
            signal.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError')), { once: true });
          });
          setWaitingForUser(null);
        }
        if (signal.aborted) return;

        // 6. Pause after
        if (step.pauseAfter) {
          await abortableDelay(step.pauseAfter, signal);
        }
        if (signal.aborted) return;

        // 7. Advance
        if (stepIndex >= DEMO_STEPS.length - 1) {
          setFinished(true);
        } else {
          setStepIndex(prev => prev + 1);
        }
      } catch {
        // AbortError or any error — step was intentionally cancelled
      }
    })();

    return () => {
      abort.abort();
      window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex]);

  // ── Render ────────────────────────────────────────────────────────────────
  const step = DEMO_STEPS[stepIndex];
  const progressPct = ((stepIndex + (speaking ? 0.5 : 0)) / DEMO_STEPS.length) * 100;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col bg-gray-950 text-white rounded-2xl shadow-2xl border border-gray-800 w-[520px] max-w-[96vw] overflow-hidden"
    >
      {/* Progress bar */}
      <div className="h-1 bg-gray-800 w-full">
        <div
          className="h-full bg-violet-500 transition-all duration-700"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="px-5 py-4 flex items-start gap-4">
        {/* Speaking indicator */}
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors duration-300 ${
            speaking && !paused ? 'bg-violet-600 animate-pulse' : paused ? 'bg-amber-600' : 'bg-gray-700'
          }`}
        >
          <Mic size={15} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider font-medium mb-0.5">
            {waitingForUser ? 'Acción requerida' : finished ? 'Demo finalizada' : paused ? 'En pausa' : 'Demo en curso'}
            {' · '}
            <span className="text-gray-600">{stepIndex + 1}/{DEMO_STEPS.length}</span>
          </p>

          <p className="text-sm font-semibold text-white leading-tight">
            {finished ? '¡Demo finalizada!' : step?.label}
          </p>

          {/* User wait message */}
          {waitingForUser && (
            <div className="mt-3 rounded-xl border border-amber-700/50 bg-amber-900/30 px-3 py-2.5">
              <p className="text-xs text-amber-200 whitespace-pre-line leading-relaxed">
                {waitingForUser}
              </p>
              <button
                onClick={handleContinue}
                className="mt-2.5 flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
              >
                <UserCheck size={13} />
                Continuar
              </button>
            </div>
          )}

          {/* Step dots — clickable for quick navigation */}
          {!waitingForUser && (
            <div className="flex gap-1 mt-2.5 flex-wrap">
              {DEMO_STEPS.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => jumpToStep(i)}
                  title={s.label}
                  className={`h-1.5 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-violet-400 ${
                    i < stepIndex
                      ? 'bg-violet-400 w-4'
                      : i === stepIndex
                      ? 'bg-violet-500 w-7'
                      : 'bg-gray-700 w-4 hover:bg-gray-500'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
          <button
            onClick={() => jumpToStep(stepIndex - 1)}
            disabled={stepIndex === 0 || finished}
            className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            aria-label="Paso anterior"
            title="Paso anterior"
          >
            <ChevronLeft size={15} />
          </button>

          <button
            onClick={handlePauseResume}
            disabled={finished || !!waitingForUser}
            className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            aria-label={paused ? 'Reanudar' : 'Pausar'}
            title={paused ? 'Reanudar' : 'Pausar'}
          >
            {paused ? <Play size={13} className="fill-white" /> : <Pause size={13} />}
          </button>

          <button
            onClick={() => jumpToStep(stepIndex + 1)}
            disabled={stepIndex >= DEMO_STEPS.length - 1 || finished}
            className="w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            aria-label="Siguiente paso"
            title="Siguiente paso"
          >
            <ChevronRight size={15} />
          </button>

          <button
            onClick={handleStop}
            className="flex items-center gap-1.5 px-3 py-1.5 ml-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium transition-colors"
            aria-label="Salir de la demo"
            title="Salir de la demo"
          >
            <X size={13} />
            Salir
          </button>
        </div>
      </div>
    </div>
  );
}

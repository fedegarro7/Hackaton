// US216: Evidencia del uso de IA durante el SDLC para el jurado del hackathon
import { useEffect } from 'react';
import { Sparkles, Play } from 'lucide-react';
import EvidenceSection, { type EvidenceSectionProps } from '../components/shared/EvidenceSection';
import { useDemo } from '../components/demo/DemoContext';

// Capturas de evidencia del uso de IA en el SDLC
import copilotAsk from '../assets/ai-journey/copilot-ask.png';
import copilotPlan from '../assets/ai-journey/copilot-plan.png';
import copilotAgent from '../assets/ai-journey/copilot-agent.png';
import azureDevopsBacklog from '../assets/ai-journey/azure-devops-backlog.png';
import azureDevopsBacklog1 from '../assets/ai-journey/azure-devops-backlog1.png';
import arquitecturaInstructions from '../assets/ai-journey/arquitectura-instructions.png';
import playwrightTests from '../assets/ai-journey/playwright-tests.png';
import playwrightTests1 from '../assets/ai-journey/playwright-tests1.png';
import playwrightTests2 from '../assets/ai-journey/playwright-tests2.png';
import iaEmbebida from '../assets/ai-journey/ia-embebida.png';
import iaEmbebida1 from '../assets/ai-journey/ia-embebida1.png';
import iaEmbebida2 from '../assets/ai-journey/ia-embebida2.png';
import iaEmbebida3 from '../assets/ai-journey/ia-embebida3.png';
import foundryAgent from '../assets/ai-journey/foundry-agent.png';
import figmaDiseno from '../assets/ai-journey/figma-diseno.png';
// Capturas de evidencia generadas de la app (features de IA en el producto)
import featureInsights from '../assets/ai-journey/feature-insights.png';
import featureSesgo from '../assets/ai-journey/feature-sesgo.png';
import featureVoz from '../assets/ai-journey/feature-voz.png';
import featureAgente from '../assets/ai-journey/feature-agente.png';
import presentacionArmory from '../assets/ai-journey/presentacion-armory.png';
import customAgent from '../assets/ai-journey/custom-agent.png';

// Cada entrada es un <EvidenceSection/>. Las secciones sin imagen muestran un
// placeholder "Captura pendiente". Orden = cronología del SDLC.
const sections: EvidenceSectionProps[] = [
  {
    title: 'Requisitos — MCP de Azure DevOps',
    subtitle: 'Del backlog al PR, gestionado con IA',
    description:
      'El ciclo arranca en el backlog. Con el MCP de Azure DevOps integrado en Copilot, la IA generó las User Stories con criterios de aceptación, y durante el desarrollo creó las branches y abrió los Pull Requests vinculados a cada historia.',
    evidence: [
      '22 User Stories con criterios de aceptación en Azure DevOps Boards',
      'Branches y Pull Requests creados por la IA',
      'Trazabilidad de historia → rama → PR',
    ],
    images: [
      { src: azureDevopsBacklog, alt: 'Backlog de User Stories en Azure DevOps Boards' },
      { src: azureDevopsBacklog1, alt: 'Detalle de una User Story con criterios de aceptación' },
    ],
    color: 'blue',
  },
  {
    title: 'Análisis — Copilot Modo Ask',
    subtitle: 'Comprensión, sin tocar código',
    description:
      'Antes de escribir una línea preguntamos en modo Ask: validamos decisiones de arquitectura, comparamos opciones y resolvimos dudas técnicas concretas del proyecto.',
    evidence: [
      'Decisiones de arquitectura (estructura front/back, capa de servicios)',
      'Comparar opciones reales: qué modelo de Azure AI Foundry usar, cómo manejar el .env',
      'Entender código existente antes de modificarlo',
    ],
    imageSrc: copilotAsk,
    imageAlt: 'Copilot en modo Ask asistiendo en la comprensión del código',
    color: 'green',
  },
  {
    title: 'Planificación — Copilot Modo Plan',
    subtitle: 'Diseño del approach antes de codear',
    description:
      'Antes de implementar cada User Story usamos el modo Plan para desglosar el trabajo: qué capas toca (endpoint, servicio de IA, UI, test), en qué orden y dónde ubicar cada feature.',
    evidence: [
      'Desglose de cada feature en pasos concretos',
      'Definición del approach (ej: flujo del AI Match, ubicación de la guía de entrevista)',
      'Anticipación de conflictos antes de programar',
    ],
    imageSrc: copilotPlan,
    imageAlt: 'Copilot en modo Plan asistiendo en la planificación del trabajo',
    color: 'yellow',
  },
  {
    title: 'Diseño — MCP de Figma',
    subtitle: 'El diseño no quedó en una imagen: viajó a código',
    description:
      'Conectamos el diseño de Figma con Copilot a través del MCP de Figma: la IA leyó los design tokens y la estructura visual y los portó a componentes React con TailwindCSS, manteniendo consistencia visual.',
    evidence: [
      'Diseño de la UI en Figma (tokens: colores, tipografía, espaciado)',
      'MCP de Figma integrado en Copilot',
      'Componentes React + Tailwind portados del diseño',
    ],
    imageSrc: figmaDiseno,
    imageAlt: 'Captura del diseño de la aplicación en Figma',
    color: 'rose',
  },
  {
    title: 'Contexto del proyecto — copilot-instructions',
    subtitle: 'Le dimos a la IA el contexto del proyecto',
    description:
      'Antes de desarrollar, le dimos contexto real a Copilot con un .github/copilot-instructions.md (stack, arquitectura, endpoints, modelo de IA y convenciones) que se carga en todos los modos, más instructions por path con reglas específicas para frontend y backend.',
    evidence: [
      '.github/copilot-instructions.md (contexto global)',
      'Instructions por path: frontend (React/Tailwind) y backend (Express/IA)',
      'La IA propone código alineado a nuestras convenciones desde el primer prompt',
    ],
    imageSrc: arquitecturaInstructions,
    imageAlt: 'Captura del archivo copilot-instructions.md con la arquitectura y convenciones del proyecto',
    color: 'yellow',
  },
  {
    title: 'Agente de desarrollo y skills — Copilot custom mode',
    subtitle: 'Empaquetamos nuestra forma de trabajar',
    description:
      'Definimos un chat mode propio y skills reutilizables, versionados en el repo para que todo el equipo use la misma configuración al desarrollar.',
    evidence: [
      'Chat mode "Talent Match Dev": agente de desarrollo con contexto + MCPs habilitados',
      'Prompt files / skills: /nueva-feature (US end-to-end) y /test-e2e',
      'Reproducible y compartido entre todo el equipo',
    ],
    imageSrc: customAgent,
    imageAlt: 'Custom agent "Talent Match Dev" en el selector de agentes de Copilot en VS Code',
    color: 'green',
  },
  {
    title: 'Desarrollo — Copilot Modo Agent',
    subtitle: 'De un pedido en lenguaje natural a un PR',
    description:
      'Implementamos features completas en modo Agent: escribió backend y frontend, corrió los tests, verificó en el navegador y resolvió conflictos de merge, todo bajo supervisión y terminando en un Pull Request.',
    evidence: [
      'Features end-to-end (backend + frontend + test) en una sola corrida',
      'Ejecución de comandos y tests; verificación en navegador',
      'Branches y PRs vía el MCP de Azure DevOps',
    ],
    imageSrc: copilotAgent,
    imageAlt: 'Copilot en modo Agent asistiendo en la implementación del código',
    color: 'violet',
  },
  {
    title: 'Testing — Playwright MCP',
    subtitle: 'La IA verifica su propio trabajo',
    description:
      'Los tests end-to-end se generaron y ejecutaron con el MCP de Playwright: la IA maneja el navegador, prueba cada feature contra la app real y captura evidencia. Quedan como suite de regresión reproducible.',
    evidence: [
      'Tests e2e de los flujos principales (login, talento, posiciones, match, features de IA)',
      'Validación en navegador real, no solo typecheck',
      'Tests no destructivos y reproducibles',
    ],
    images: [
      { src: playwrightTests, alt: 'Tests end-to-end ejecutándose con Playwright' },
      { src: playwrightTests1, alt: 'Reporte de resultados de los tests de Playwright' },
      { src: playwrightTests2, alt: 'Detalle de un test e2e con sus pasos' },
    ],
    color: 'rose',
  },
  {
    title: 'IA Embebida — Azure AI Foundry · grok-4.3',
    subtitle: 'Funcionalidades inteligentes en el producto',
    description:
      'La aplicación integra IA en runtime con Azure AI Foundry (grok-4.3) en todo el flujo de reclutamiento, incluyendo un ángulo de IA responsable.',
    evidence: [
      'Ingesta de talento (texto de CV y archivo PDF/Word)',
      'Interpretación de posiciones en lenguaje natural',
      'AI Matching con riesgos',
      'Búsqueda conversacional y por voz',
      'Guía de entrevista personalizada',
      'Insights estratégicos del pool',
      'Detección de sesgo en descripciones (Responsible AI)',
      'Respuestas en streaming en vivo',
    ],
    images: [
      { src: iaEmbebida, alt: 'Funcionalidad de IA embebida en el producto con grok-4.3' },
      { src: iaEmbebida1, alt: 'Ingesta e interpretación de talento con IA' },
      { src: iaEmbebida2, alt: 'AI Matching de candidatos con análisis de riesgos' },
      { src: iaEmbebida3, alt: 'Búsqueda conversacional asistida por IA' },
      { src: featureInsights, alt: 'Insights estratégicos del pool: gaps de skills y recomendaciones' },
      { src: featureSesgo, alt: 'Detección de sesgo en la descripción de una posición (Responsible AI)' },
      { src: featureVoz, alt: 'Búsqueda de talento por voz en lenguaje natural' },
      { src: foundryAgent, alt: 'Agente worgenais-agent en ejecución en Azure AI Foundry' },
    ],
    color: 'violet',
  },
  {
    title: 'Asistente agéntico — IA que ejecuta acciones',
    subtitle: 'Tool-calling con grok-4.3 dentro del producto',
    description:
      'El asistente flotante no solo responde: en modo Agente, grok-4.3 razona qué herramienta necesita, la ejecuta y maneja la app por el usuario. Muestra de forma transparente qué acción tomó.',
    evidence: [
      'Function-calling: el modelo decide la herramienta y sus parámetros',
      'Ejecuta acciones: buscar, navegar, crear talento/posición, correr el match, abrir un perfil',
      'Al crear una posición, pre-completa el formulario analizando el pedido',
      'Trazabilidad: muestra las herramientas que usó',
    ],
    imageSrc: featureAgente,
    imageAlt: 'Asistente en modo Agente mostrando la herramienta que ejecutó (buscar_talentos)',
    color: 'rose',
  },
  {
    title: 'Presentación — Agent Armory',
    subtitle: 'Hasta el deck de la demo se armó con IA',
    description:
      'La presentación de la demo se construyó con Agent Armory, un workspace de IA browser-native: canvas app, ejecución in-browser y orquestación de sub-agentes para generar y montar el material.',
    evidence: [
      'Deck de la presentación generado y montado con Agent Armory',
      'Canvas app + ejecución in-browser (Pyodide) + sub-agentes',
      'La IA acompañó el ciclo de punta a punta: hasta el material de la demo',
    ],
    imageSrc: presentacionArmory,
    imageAlt: 'Presentación de la demo de WorGenAIs armada con Agent Armory',
    color: 'blue',
  },
];

// Línea de tiempo del proceso de desarrollo asistido por IA (cronología del SDLC).
const timeline = [
  'Requisitos (ADO)',
  'Análisis (Ask)',
  'Planificación (Plan)',
  'Diseño (Figma)',
  'Contexto + Skills',
  'Desarrollo (Agent)',
  'Testing (Playwright)',
  'IA Embebida',
  'Agente IA',
  'Presentación (Armory)',
];

// Métricas de impacto del uso de IA en el proyecto.
const stats = [
  { value: '22', label: 'User Stories' },
  { value: '3', label: 'MCPs (ADO · Figma · Playwright)' },
  { value: '10', label: 'Funciones de IA en el producto' },
  { value: '100%', label: 'SDLC asistido por IA' },
];

export default function AIJourneyPage() {
  const { demoActive, startDemo } = useDemo();
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('startdemo') === '1') {
      // Limpiar el param de la URL sin recargar
      window.history.replaceState({}, '', window.location.pathname);
      startDemo();
    }
  }, [startDemo]);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-4xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-2">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              <Sparkles size={18} className="text-white" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-900" data-testid="ai-journey-title">
              AI Journey
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              data-testid="iniciar-presentacion-btn"
              onClick={() => window.open('/presentation.html?autoplay=1', '_blank')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all shadow-md hover:shadow-lg hover:opacity-90 active:scale-95"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              <Play size={14} className="fill-white" />
              Iniciar presentación
            </button>
            {ttsSupported && !demoActive && (
              <button
                onClick={startDemo}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all shadow-md hover:shadow-lg hover:opacity-90 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
              >
                <Play size={14} className="fill-white" />
                Iniciar demo
              </button>
            )}
          </div>
        </div>
        <p className="text-gray-500 mb-8 text-sm">
          Evidencia del uso de IA en cada etapa del SDLC — Equipo WorGenAIs · Hackathon GenAI 2026
        </p>

        {/* Impact metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4 text-center">
              <p className="text-2xl font-bold text-violet-700">{s.value}</p>
              <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Visual timeline of the development process */}
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-3 mb-8" aria-label="Proceso de desarrollo con IA">
          {timeline.map((step, i) => (
            <li key={step} className="flex items-center gap-2">
              {i > 0 && <span className="text-gray-300" aria-hidden="true">→</span>}
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50 text-violet-700 text-xs font-medium border border-violet-200">
                <span className="w-5 h-5 rounded-full bg-violet-600 text-white flex items-center justify-center text-[10px] font-semibold">
                  {i + 1}
                </span>
                {step}
              </span>
            </li>
          ))}
        </ol>

        <div className="space-y-5">
          {sections.map((section, i) => (
            <div key={section.title} id={`journey-section-${i}`}>
              <EvidenceSection {...section} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

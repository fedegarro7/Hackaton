// US216: Evidencia del uso de IA durante el SDLC para el jurado del hackathon
import { Sparkles, Play } from 'lucide-react';
import { useDemo } from '../components/demo/DemoContext';
import EvidenceSection, { type EvidenceSectionProps } from '../components/shared/EvidenceSection';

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

// Each entry becomes an <EvidenceSection/>. Add `imageSrc` (and `imageAlt`)
// once the corresponding screenshot is available under /src/assets.
const sections: EvidenceSectionProps[] = [
  {
    title: 'Copilot — Modo Ask',
    subtitle: 'Análisis y comprensión del código',
    description:
      'Usamos Copilot en modo Ask como asistencia para entender el código existente, revisar archivos, resolver dudas de arquitectura y validar decisiones sin modificar nada.',
    evidence: ['Comprensión del código y la estructura', 'Revisión de archivos y secciones', 'Resolución de dudas técnicas'],
    imageSrc: copilotAsk,
    imageAlt: 'Copilot en modo Ask asistiendo en la comprensión del código',
    color: 'blue',
  },
  {
    title: 'Copilot — Modo Plan',
    subtitle: 'Planificación paso a paso',
    description:
      'Usamos Copilot en modo Plan como asistencia para planificar tareas, definir los pasos a seguir, anticipar el enfoque de cada funcionalidad y preparar la resolución de conflictos antes de programar.',
    evidence: ['Planificación de tareas y features', 'Definición de pasos a seguir', 'Estrategia para resolver conflictos'],
    imageSrc: copilotPlan,
    imageAlt: 'Copilot en modo Plan asistiendo en la planificación del trabajo',
    color: 'green',
  },
  {
    title: 'Copilot — Modo Agent',
    subtitle: 'Implementación autónoma',
    description:
      'Usamos Copilot en modo Agent como asistencia para crear y editar archivos, generar componentes, ejecutar comandos y resolver conflictos de merge de forma autónoma bajo supervisión.',
    evidence: ['Creación y edición de archivos', 'Generación de componentes reutilizables', 'Resolución de conflictos y ejecución de tareas'],
    imageSrc: copilotAgent,
    imageAlt: 'Copilot en modo Agent asistiendo en la implementación del código',
    color: 'violet',
  },
  {
    title: 'Diseño — MCP de Figma',
    subtitle: 'Del diseño a componentes con IA',
    description:
      'El diseño de la interfaz se realizó en Figma y se conectó con Copilot mediante el MCP de Figma, que leyó el diseño y ayudó a portarlo a componentes React reutilizables.',
    evidence: ['Diseño de la UI en Figma', 'MCP de Figma integrado en Copilot', 'Componentes React portados del diseño'],
    imageSrc: figmaDiseno,
    imageAlt: 'Captura del diseño de la aplicación en Figma',
    color: 'rose',
  },
  {
    title: 'User Stories — MCP de Azure DevOps',
    subtitle: 'Backlog generado con IA',
    description:
      'El backlog del proyecto se generó usando el MCP de Azure DevOps integrado en Copilot, creando User Stories con criterios de aceptación y tareas técnicas.',
    evidence: ['Backlog completo en Azure DevOps Boards', 'Criterios de aceptación por historia'],
    images: [
      { src: azureDevopsBacklog, alt: 'Backlog de User Stories en Azure DevOps Boards' },
      { src: azureDevopsBacklog1, alt: 'Detalle de una User Story con criterios de aceptación' },
    ],
    color: 'blue',
  },
  {
    title: 'Arquitectura — instructions.md',
    subtitle: 'Diseño asistido por IA',
    description:
      'La arquitectura y las convenciones del proyecto quedaron documentadas en instructions.md, generado con asistencia de IA para guiar todo el desarrollo.',
    evidence: ['Convenciones de código', 'Stack y estructura de carpetas'],
    imageSrc: arquitecturaInstructions,
    imageAlt: 'Captura del archivo instructions.md con la arquitectura y convenciones del proyecto',
    color: 'yellow',
  },
  {
    title: 'Testing — Playwright MCP',
    subtitle: 'Tests e2e generados con IA',
    description:
      'Los tests end-to-end se generaron y ejecutaron usando el MCP de Playwright, cubriendo los flujos principales de la aplicación.',
    evidence: ['Tests e2e de los flujos principales', 'Validación automatizada en navegador'],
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
      'La aplicación integra IA en runtime mediante Azure AI Foundry con el modelo grok-4.3: ingesta de CVs, interpretación de posiciones, matching de candidatos y búsqueda conversacional.',
    evidence: ['Ingesta de talento', 'Interpretación de posiciones', 'AI Matching con riesgos', 'Búsqueda conversacional'],
    images: [
      { src: iaEmbebida, alt: 'Funcionalidad de IA embebida en el producto con grok-4.3' },
      { src: iaEmbebida1, alt: 'Ingesta e interpretación de talento con IA' },
      { src: iaEmbebida2, alt: 'AI Matching de candidatos con análisis de riesgos' },
      { src: iaEmbebida3, alt: 'Búsqueda conversacional asistida por IA' },
      { src: foundryAgent, alt: 'Agente worgenais-agent en ejecución en Azure AI Foundry' },
    ],
    color: 'violet',
  },
];

// Visual timeline of the AI-assisted development process.
const timeline = ['Análisis (Ask)', 'Planificación (Plan)', 'Desarrollo (Agent)', 'Diseño (Figma)', 'Testing (Playwright)', 'IA Embebida'];

export default function AIJourneyPage() {
  const { demoActive, startDemo } = useDemo();
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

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

          {ttsSupported && !demoActive && (
            <button
              onClick={startDemo}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all shadow-md hover:shadow-lg hover:opacity-90 active:scale-95 flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
            >
              <Play size={14} className="fill-white" />
              Iniciar Demo
            </button>
          )}
        </div>
        <p className="text-gray-500 mb-8 text-sm">
          Evidencia del uso de IA en cada etapa del SDLC — Equipo WorGenAIs · Hackathon GenAI 2026
        </p>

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

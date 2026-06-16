// US15: Evidencia del uso de IA durante el SDLC para el jurado
import { Sparkles, CheckCircle2 } from 'lucide-react';

const sections = [
  {
    title: 'Análisis y Diseño',
    subtitle: 'Copilot Ask Mode + Azure DevOps MCP',
    description: 'User Stories generadas con Copilot en modo Ask usando el MCP de Azure DevOps.',
    evidence: ['Backlog creado en Azure DevOps', 'instructions.md generado con arquitectura'],
    color: 'blue',
  },
  {
    title: 'Desarrollo',
    subtitle: 'Copilot Plan & Agent Mode',
    description: 'Scaffold y features implementados con Copilot en modos Plan y Agent.',
    evidence: ['Scaffold del proyecto', 'Componentes generados desde Figma MCP', 'Routes y servicios'],
    color: 'green',
  },
  {
    title: 'Testing',
    subtitle: 'Playwright MCP',
    description: 'Tests e2e generados y ejecutados con Playwright MCP.',
    evidence: ['talent-match.spec.ts', 'Cobertura de los 5 flujos principales'],
    color: 'yellow',
  },
  {
    title: 'IA Embebida',
    subtitle: 'Azure AI Foundry · GPT-4o',
    description: 'Funcionalidades de IA integradas: ingesta, interpretación, matching y búsqueda conversacional.',
    evidence: ['Talent Ingestion', 'Job Understanding', 'AI Matching con riesgos', 'Búsqueda Conversacional'],
    color: 'violet',
  },
];

const colorMap: Record<string, string> = {
  blue: 'border-blue-400 bg-blue-50/60',
  green: 'border-emerald-400 bg-emerald-50/60',
  yellow: 'border-amber-400 bg-amber-50/60',
  violet: 'border-violet-400 bg-violet-50/60',
};

export default function AIJourneyPage() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 sm:p-8 max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6D5AE6, #8B73FF)' }}
          >
            <Sparkles size={18} className="text-white" />
          </div>
          <h2 className="text-2xl font-semibold text-gray-900" data-testid="ai-journey-title">
            AI Journey
          </h2>
        </div>
        <p className="text-gray-500 mb-8 text-sm">
          Evidencia del uso de IA en cada etapa del SDLC — Equipo WorGenAIs · Hackathon GenAI 2026
        </p>
        <div className="space-y-5">
          {sections.map(section => (
            <div
              key={section.title}
              className={`border-l-4 rounded-2xl p-6 bg-white border border-gray-100 shadow-sm ${colorMap[section.color]}`}
            >
              <h3 className="text-lg font-semibold text-gray-900">{section.title}</h3>
              <p className="text-sm font-medium text-violet-600 mb-2">{section.subtitle}</p>
              <p className="text-gray-600 mb-3 text-sm leading-relaxed">{section.description}</p>
              <ul className="space-y-1.5">
                {section.evidence.map(item => (
                  <li key={item} className="text-sm text-gray-600 flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

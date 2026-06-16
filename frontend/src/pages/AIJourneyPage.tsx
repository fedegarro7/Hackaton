// US15: Evidencia del uso de IA durante el SDLC para el jurado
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
    color: 'purple',
  },
];

const colorMap: Record<string, string> = {
  blue: 'border-blue-500 bg-blue-50',
  green: 'border-green-500 bg-green-50',
  yellow: 'border-yellow-500 bg-yellow-50',
  purple: 'border-purple-500 bg-purple-50',
};

export default function AIJourneyPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-purple-700 mb-2" data-testid="ai-journey-title">
          AI Journey
        </h2>
        <p className="text-gray-500 mb-8">Evidencia del uso de IA en cada etapa del SDLC — Equipo WorGenAIs · Hackathon GenAI 2026</p>
        <div className="space-y-6">
          {sections.map(section => (
            <div key={section.title} className={`border-l-4 rounded-xl p-6 ${colorMap[section.color]}`}>
              <h3 className="text-lg font-bold text-gray-800">{section.title}</h3>
              <p className="text-sm font-medium text-gray-500 mb-2">{section.subtitle}</p>
              <p className="text-gray-700 mb-3">{section.description}</p>
              <ul className="space-y-1">
                {section.evidence.map(item => (
                  <li key={item} className="text-sm text-gray-600 flex items-center gap-2">
                    <span className="text-green-500">✓</span> {item}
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

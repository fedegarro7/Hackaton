// US10: Ejecutar match de IA para una posición
// US11: Ver score, justificación, skills faltantes y riesgos por candidato
export default function MatchPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-4" data-testid="match-page-title">
          AI Matching
        </h2>
        <p className="text-gray-500">
          Implementar: trigger de match, resultados con score, skills cubiertas/faltantes y riesgos.
        </p>
      </div>
    </div>
  );
}

// US10: Ejecutar match de IA para una posición
// US11: Ver score, justificación, skills faltantes y riesgos por candidato
import PageContainer from '../components/shared/PageContainer';

export default function MatchPage() {
  return (
    <PageContainer>
      <h2 className="text-2xl font-bold text-gray-800 mb-4" data-testid="match-page-title">
        AI Matching
      </h2>
      <p className="text-gray-500">
        Implementar: trigger de match, resultados con score, skills cubiertas/faltantes y riesgos.
      </p>
    </PageContainer>
  );
}

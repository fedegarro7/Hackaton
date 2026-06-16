// US02: Registrar talento (interno/externo)
// US03: Editar talento y cambiar estado
// US04: Filtrar pool por skill, seniority, origen, disponibilidad
// US12: Ingesta de talento desde CV/LinkedIn (IA)
// US14: Búsqueda conversacional (IA)
export default function TalentPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-4" data-testid="talent-page-title">
          Pool de Talento
        </h2>
        <p className="text-gray-500">
          Implementar: lista con filtros, formulario de creación, edición, cambio de estado,
          ingesta por IA y búsqueda conversacional.
        </p>
      </div>
    </div>
  );
}

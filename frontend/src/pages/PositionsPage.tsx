// US07: Crear posición abierta con skills requeridas
// US08: Ver todas las posiciones con filtro por estado
// US09: Actualizar o cerrar una posición
// US13: Interpretación de posición en lenguaje natural (IA)
import PageContainer from '../components/shared/PageContainer';

export default function PositionsPage() {
  return (
    <PageContainer>
      <h2 className="text-2xl font-bold text-gray-800 mb-4" data-testid="positions-page-title">
        Posiciones
      </h2>
      <p className="text-gray-500">
        Implementar: lista de posiciones, formulario con interpretación IA, edición y cierre.
      </p>
    </PageContainer>
  );
}

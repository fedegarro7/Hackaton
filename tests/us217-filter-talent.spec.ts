import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@talentmatch.com', password: 'admin123' };

async function login(page: Parameters<typeof test>[1] extends (...args: infer A) => unknown ? A[0] : never) {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/', { timeout: 8000 });
}

test.describe('US217 — Filtrar pool de talento por skill, seniority y estado', () => {
  test('los 4 filtros (skill, seniority, origen, estado) están presentes', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    await expect(page.getByTestId('talent-page-title')).toBeVisible();

    // Barra de búsqueda
    await expect(page.getByPlaceholder('Buscar por nombre o rol...')).toBeVisible();

    // 4 selectores
    const selects = page.locator('select');
    await expect(selects).toHaveCount(4);

    // El filtro de estado existe y tiene las opciones correctas
    const statusFilter = page.getByTestId('filter-status');
    await expect(statusFilter).toBeVisible();
    await expect(statusFilter.locator('option')).toHaveText(['Todos', 'Disponible', 'Asignado']);
  });

  test('filtrar por estado Disponible oculta talentos Asignados', async ({ page }) => {
    await login(page);

    // Crear talento Disponible
    await page.goto('/talent');
    await page.getByRole('button', { name: /agregar talento/i }).click();
    await page.getByPlaceholder('Ana García').fill('Talento Disponible US217');
    await page.getByPlaceholder('ana@empresa.com').fill(`us217-disponible-${Date.now()}@test.com`);
    await page.getByPlaceholder('Frontend Developer').fill('QA Engineer');
    await page.getByRole('button', { name: /guardar/i }).click();
    await expect(page.getByText('Talento Disponible US217')).toBeVisible({ timeout: 8000 });

    // Aplicar filtro Disponible — talento recién creado (status=available) debe seguir visible
    await page.getByTestId('filter-status').selectOption('Disponible');
    await expect(page.getByText('Talento Disponible US217')).toBeVisible();

    // Aplicar filtro Asignado — talento recién creado no debe aparecer
    await page.getByTestId('filter-status').selectOption('Asignado');
    await expect(page.getByText('Talento Disponible US217')).not.toBeVisible();

    // Reset a Todos — vuelve a aparecer
    await page.getByTestId('filter-status').selectOption('Todos');
    await expect(page.getByText('Talento Disponible US217')).toBeVisible();
  });

  test('filtrar por texto busca por nombre y rol', async ({ page }) => {
    await login(page);
    await page.goto('/talent');

    const searchInput = page.getByPlaceholder('Buscar por nombre o rol...');
    await searchInput.fill('xxxxxxxxxxxxxxnotexistxxxxxxxx');

    // No hay resultados — debe mostrar el empty state
    await expect(page.getByText('No se encontraron resultados')).toBeVisible();

    // Limpiar búsqueda
    await searchInput.clear();
    await expect(page.getByText('No se encontraron resultados')).not.toBeVisible();
  });
});

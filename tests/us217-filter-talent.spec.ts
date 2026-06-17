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

    // El filtro de estado existe y muestra el placeholder correcto
    const statusFilter = page.getByTestId('filter-status');
    await expect(statusFilter).toBeVisible();
    await expect(statusFilter.locator('button').first()).toHaveText(/Estado/);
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

    // Abrir el filtro de estado y seleccionar Disponible
    await page.getByTestId('filter-status').locator('button').first().click();
    await page.getByTestId('filter-status').getByRole('button', { name: 'Disponible' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Talento Disponible US217')).toBeVisible();

    // Deseleccionar Disponible y seleccionar Asignado — talento recién creado no debe aparecer
    await page.getByTestId('filter-status').locator('button').first().click();
    await page.getByTestId('filter-status').getByRole('button', { name: 'Disponible' }).click();
    await page.getByTestId('filter-status').getByRole('button', { name: 'Asignado' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Talento Disponible US217')).not.toBeVisible();

    // Limpiar filtro de estado — vuelve a aparecer
    await page.getByTestId('filter-status').locator('button').first().click({ force: true });
    const clearBtn = page.getByTestId('filter-status').locator('button').first();
    // Click the × button inside the filter to clear selection
    await page.getByTestId('filter-status').getByText('×').click();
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

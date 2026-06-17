import { test, expect, type Page } from '@playwright/test';

// E2E de las features principales de Talent Match.
// Las acciones que mutarían datos (guardar, confirmar asignación, cubrir
// posición) se ejecutan hasta el punto de verificación y luego se CANCELAN,
// para no ensuciar los datos que se usan en la demo.

const ADMIN = { email: 'admin@talentmatch.com', password: 'admin123' };
const AI_TIMEOUT = 90_000; // grok-4.3 tiene time-to-first-token variable

async function login(page: Page) {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/', { timeout: 8000 });
}

async function openFirstPositionDetail(page: Page) {
  await page.goto('/positions');
  await expect(page.getByTestId('positions-page-title')).toBeVisible();
  // Las cards navegan a /positions/:id al hacer click.
  await page.locator('h3').first().click();
  await expect(page).toHaveURL(/\/positions\/.+/);
  await expect(page.getByTestId('position-detail-title')).toBeVisible();
}

test.describe('Talent Match — features principales', () => {
  test.setTimeout(150_000);

  test('US213/221 — AI Match: rankea candidatos del pool', async ({ page }) => {
    await login(page);
    await openFirstPositionDetail(page);

    await page.getByRole('button', { name: /Buscar candidatos con IA/i }).click();
    await expect(page).toHaveURL(/\/match$/);
    await expect(page.getByTestId('match-page-title')).toBeAttached();

    // autoSearch dispara el match; esperamos resultados o el vacío explícito.
    await expect(
      page.getByText(/Candidatos recomendados|No hay candidatos disponibles/i)
    ).toBeVisible({ timeout: AI_TIMEOUT });
  });

  test('US212 — Confirmar candidato abre el modal de asignación', async ({ page }) => {
    await login(page);
    await openFirstPositionDetail(page);
    await page.getByRole('button', { name: /Buscar candidatos con IA/i }).click();

    const recomendados = page.getByText(/Candidatos recomendados/i);
    const vacio = page.getByText(/No hay candidatos disponibles/i);
    await expect(recomendados.or(vacio)).toBeVisible({ timeout: AI_TIMEOUT });

    // Solo si hay candidatos: abrimos el modal de confirmación y cancelamos
    // (no confirmamos para no marcar la posición como cubierta).
    if (await recomendados.isVisible()) {
      await page.getByRole('button', { name: /Seleccionar candidato/i }).first().click();
      await expect(page.getByRole('heading', { name: /Confirmar selección/i })).toBeVisible();
      await page.getByRole('button', { name: /^Cancelar$/i }).click();
      await expect(page.getByRole('heading', { name: /Confirmar selección/i })).toBeHidden();
    }
  });

  test('US211 — Describir posición en lenguaje natural (IA) pre-rellena el form', async ({ page }) => {
    await login(page);
    await page.goto('/positions');
    await page.getByRole('button', { name: /Nueva posición/i }).click();
    await expect(page.getByRole('heading', { name: 'Nueva posición' })).toBeVisible();

    await page.getByPlaceholder(/Necesito un senior/i).fill(
      'Necesito un desarrollador backend senior con experiencia en Node.js, PostgreSQL y AWS para liderar el equipo de plataforma.'
    );
    await page.getByRole('button', { name: /Analizar con IA/i }).click();

    // La IA debe completar el título del rol.
    const titleInput = page.getByPlaceholder(/Senior React Developer/i);
    await expect(titleInput).not.toHaveValue('', { timeout: AI_TIMEOUT });

    // No guardamos: cerramos el panel.
    await page.getByRole('button', { name: /^Cancelar$/i }).click();
  });

  test('US210 — Ingesta de CV con IA pre-rellena el talento', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    await page.getByRole('button', { name: /Agregar talento/i }).click();
    await expect(page.getByRole('heading', { name: 'Agregar talento' })).toBeVisible();

    await page.getByPlaceholder(/Pegá aquí el CV/i).fill(
      'María González — Senior Backend Engineer. Email: maria.gonzalez@example.com. ' +
      '7 años de experiencia en Java, Spring Boot, Kubernetes y AWS. Tech Lead del equipo de pagos.'
    );
    await page.getByRole('button', { name: /Extraer con IA/i }).click();

    // La IA debe completar el nombre.
    const nameInput = page.getByPlaceholder('Ana García');
    await expect(nameInput).not.toHaveValue('', { timeout: AI_TIMEOUT });

    // No guardamos: cerramos el panel.
    await page.getByRole('button', { name: /^Cancelar$/i }).click();
  });

  test('Guía para entrevista (IA) abre desde el detalle del perfil', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    // Abrir el detalle del primer talento.
    await page.locator('p.font-semibold').first().click();
    await expect(page).toHaveURL(/\/talent\/.+/);

    await page.getByRole('button', { name: /Guía para entrevista/i }).click();
    await expect(page.getByText(/Guía de entrevista/i)).toBeVisible();
    await expect(page.getByText(/Preguntas clave/i)).toBeVisible({ timeout: AI_TIMEOUT });
  });

  test('US209 — Editar posición permite cambiar el estado', async ({ page }) => {
    await login(page);
    await openFirstPositionDetail(page);

    await page.getByRole('button', { name: /^Editar$/i }).click();
    await expect(page.getByRole('heading', { name: /Editar posición/i })).toBeVisible();
    // El selector de estado debe estar disponible (Abierta / En proceso / Cubierta).
    await expect(page.getByRole('combobox')).toBeVisible();
    await page.getByRole('button', { name: /^Cancelar$/i }).click();
  });

  test('US208 — Cambiar estado del talento desde el detalle', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    await page.locator('p.font-semibold').first().click();
    await expect(page).toHaveURL(/\/talent\/.+/);

    // El badge de estado abre un dropdown con las transiciones permitidas.
    await page.getByTitle(/Cambiar estado/i).click();
    // El header del dropdown y la opción "Inactivo" son únicos (el badge ya dice "Disponible").
    await expect(page.getByText('Cambiar estado', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Inactivo' })).toBeVisible();
  });
});

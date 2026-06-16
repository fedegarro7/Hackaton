import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@talentmatch.com', password: 'admin123' };

async function login(page: Parameters<typeof test>[1] extends (...args: infer A) => unknown ? A[0] : never) {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/', { timeout: 8000 });
}

test('US01 — Login redirige al dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/', { timeout: 8000 });
  await page.screenshot({ path: 'screenshots/01-dashboard.png', fullPage: true });
});

test('US02 — Talento: carga desde API y crea nuevo', async ({ page }) => {
  await login(page);
  await page.goto('/talent');
  await expect(page.getByTestId('talent-page-title')).toBeVisible();
  await page.screenshot({ path: 'screenshots/02a-talent-empty.png', fullPage: true });

  // Abrir panel
  await page.getByRole('button', { name: /agregar talento/i }).click();
  await expect(page.getByRole('heading', { name: 'Agregar talento' })).toBeVisible();

  // Llenar formulario
  await page.getByPlaceholder('Ana García').fill('Juan Pérez');
  await page.getByPlaceholder('ana@empresa.com').fill('juan.perez@accenture.com');
  await page.getByPlaceholder('Frontend Developer').fill('React Developer');

  // Agregar skill
  await page.getByPlaceholder('React, .NET, AWS...').fill('React');
  await page.keyboard.press('Enter');
  await expect(page.getByText('React· intermedio')).toBeVisible();

  await page.screenshot({ path: 'screenshots/02b-talent-form.png', fullPage: true });

  // Guardar
  await page.getByRole('button', { name: /guardar/i }).click();

  // Debe aparecer en la lista
  await expect(page.getByText('Juan Pérez')).toBeVisible({ timeout: 8000 });
  await page.screenshot({ path: 'screenshots/02c-talent-created.png', fullPage: true });
});

test('US05 — Posiciones: carga desde API y crea nueva', async ({ page }) => {
  await login(page);
  await page.goto('/positions');
  await expect(page.getByTestId('positions-page-title')).toBeVisible();
  await page.screenshot({ path: 'screenshots/03a-positions-empty.png', fullPage: true });

  // Abrir panel
  await page.getByRole('button', { name: /nueva posición/i }).click();
  await expect(page.getByRole('heading', { name: 'Nueva posición' })).toBeVisible();

  // Llenar formulario
  await page.getByPlaceholder(/senior react developer/i).fill('Senior React Developer');
  await page.getByPlaceholder(/responsabilidades/i).fill('Buscamos un developer con experiencia en React y TypeScript para liderar el frontend del producto.');

  // Agregar skill
  await page.getByPlaceholder('React, .NET, AWS...').fill('React');
  await page.keyboard.press('Enter');
  await page.getByPlaceholder('React, .NET, AWS...').fill('TypeScript');
  await page.keyboard.press('Enter');

  await page.screenshot({ path: 'screenshots/03b-position-form.png', fullPage: true });

  // Guardar
  await page.getByRole('button', { name: /guardar posición/i }).click();

  // Debe aparecer en la lista
  await expect(page.getByText('Senior React Developer')).toBeVisible({ timeout: 8000 });
  await page.screenshot({ path: 'screenshots/03c-position-created.png', fullPage: true });
});

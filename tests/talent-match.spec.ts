import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@talentmatch.com', password: 'admin123' };

async function login(page: Parameters<typeof test>[1] extends (...args: infer A) => unknown ? A[0] : never) {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/');
}

test.describe('US01 — Autenticación', () => {
  test('login con credenciales válidas redirige al dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('email-input').fill(ADMIN.email);
    await page.getByTestId('password-input').fill(ADMIN.password);
    await page.getByTestId('login-button').click();
    await expect(page).toHaveURL('/');
    await expect(page.getByText('Dashboard')).toBeVisible();
  });

  test('login con credenciales inválidas muestra error', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('email-input').fill('wrong@email.com');
    await page.getByTestId('password-input').fill('wrongpassword');
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('error-message')).toBeVisible();
    await expect(page).toHaveURL('/login');
  });
});

test.describe('US08 — Gestión de posiciones', () => {
  test('navegar a posiciones muestra la página correcta', async ({ page }) => {
    await login(page);
    await page.goto('/positions');
    await expect(page.getByTestId('positions-page-title')).toBeVisible();
  });
});

test.describe('US04 — Pool de talento', () => {
  test('navegar a talento muestra la página correcta', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    await expect(page.getByTestId('talent-page-title')).toBeVisible();
  });
});

test.describe('US15 — AI Journey', () => {
  test('página AI Journey es accesible y muestra las secciones del SDLC', async ({ page }) => {
    await login(page);
    await page.goto('/ai-journey');
    await expect(page.getByTestId('ai-journey-title')).toBeVisible();
    await expect(page.getByText('Análisis y Diseño')).toBeVisible();
    await expect(page.getByText('Desarrollo')).toBeVisible();
    await expect(page.getByText('Testing')).toBeVisible();
    await expect(page.getByText('IA Embebida')).toBeVisible();
  });
});

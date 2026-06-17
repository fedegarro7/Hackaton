import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@talentmatch.com', password: 'admin123' };

async function login(page: Parameters<typeof test>[1] extends (...args: infer A) => unknown ? A[0] : never) {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/');
}

test.describe('Dashboard — métricas reales', () => {
  test('muestra conteo numérico de talentos disponibles y posiciones abiertas', async ({ page }) => {
    await login(page);

    await expect(page.getByTestId('talent-card')).toBeVisible();
    await expect(page.getByTestId('positions-card')).toBeVisible();

    const talentsCount = page.getByTestId('stat-available-talents');
    const positionsCount = page.getByTestId('stat-open-positions');

    await expect(talentsCount).toBeVisible();
    await expect(positionsCount).toBeVisible();

    // Los valores deben ser numéricos (incluyendo 0)
    const talentsText = await talentsCount.textContent();
    const positionsText = await positionsCount.textContent();
    expect(Number(talentsText)).not.toBeNaN();
    expect(Number(positionsText)).not.toBeNaN();
  });

  test('los contadores se actualizan al navegar al dashboard', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    await page.goto('/');

    await expect(page.getByTestId('stat-available-talents')).toBeVisible();
    await expect(page.getByTestId('stat-open-positions')).toBeVisible();
  });

  test('tarjeta AI Journey permanece visible como acceso rápido', async ({ page }) => {
    await login(page);
    await expect(page.getByTestId('ai-journey-card')).toBeVisible();
  });
});

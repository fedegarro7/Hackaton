import { test, expect, type Page } from '@playwright/test';

const ADMIN = { email: 'admin@talentmatch.com', password: 'admin123' };
const SHOT = 'screenshots/jury';

async function login(page: Page) {
  await page.goto('/login');
  await page.getByTestId('email-input').fill(ADMIN.email);
  await page.getByTestId('password-input').fill(ADMIN.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL('/');
}

test.describe('Jury features', () => {
  test.setTimeout(120_000);

  test('1. Insights del pool con IA (Dashboard)', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: /Generar insights/i }).click();
    // Wait for the AI summary block to appear (real grok-4.3 call).
    await expect(page.getByText(/Generado por grok-4.3/i)).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText(/Gaps de skills/i)).toBeVisible();
    await expect(page.getByText(/Recomendaciones/i)).toBeVisible();
    await page.screenshot({ path: `${SHOT}-1-insights.png`, fullPage: true });
  });

  test('2. Detector de sesgo (Posiciones)', async ({ page }) => {
    await login(page);
    await page.goto('/positions');
    // Open the create panel.
    await page.getByRole('button', { name: /Nueva posición|Crear posición|Agregar/i }).first().click();
    await page.getByPlaceholder(/Senior React Developer/i).fill('Backend Engineer');
    await page.getByPlaceholder(/responsabilidades y contexto/i).fill(
      'Buscamos un desarrollador joven y dinamico, nativo digital, dispuesto a trabajar bajo presion. Se requiere un chico con ganas y sin compromisos familiares.'
    );
    await page.getByRole('button', { name: /Revisar sesgo/i }).click();
    await expect(page.getByText(/Inclusividad/i)).toBeVisible({ timeout: 90_000 });
    await expect(page.getByRole('button', { name: /Aplicar versión inclusiva/i })).toBeVisible();
    await page.screenshot({ path: `${SHOT}-2-bias.png`, fullPage: true });
  });

  test('3. Streaming en asistente flotante', async ({ page }) => {
    await login(page);
    // Open floating assistant.
    await page.getByRole('button', { name: /Abrir asistente/i }).click();
    const input = page.getByPlaceholder(/React senior/i);
    await input.fill('necesito alguien que sepa React');
    await page.getByRole('button', { name: /Enviar mensaje/i }).click();

    const panel = page.locator('[aria-label="Chat del asistente de talento"]');

    // grok-4.3 has a high time-to-first-token; wait for the streamed prose to
    // actually appear (a fresh assistant bubble beyond the welcome + user msg).
    await expect
      .poll(async () => (await panel.allTextContents()).join(' ').length, { timeout: 45_000, intervals: [1000] })
      .toBeGreaterThan(260);

    await page.waitForTimeout(1500);
    await panel.screenshot({ path: `${SHOT}-3-stream-final.png` });
  });

  test('4. Botón de voz visible en búsqueda conversacional', async ({ page }) => {
    await login(page);
    await page.goto('/talent');
    // Mic button has title "Buscar por voz".
    const mic = page.getByTitle(/Buscar por voz/i);
    await expect(mic).toBeVisible({ timeout: 10_000 });
    await page.screenshot({ path: `${SHOT}-4-voice.png`, fullPage: true });
  });
});

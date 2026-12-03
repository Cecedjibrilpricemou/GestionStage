import { expect, test } from '@playwright/test';
import { simuler } from './outils';

/** Point 13 — inscription entreprise : le pays du siège est obligatoire (KYC). */
test.describe('Inscription entreprise', () => {
  test('la première étape exige le pays du siège', async ({ page }) => {
    await simuler(page);
    await page.goto('/pro/inscription');

    await page.getByRole('button', { name: /Continuer/ }).click();
    await expect(page.getByText('Indiquez le pays du siège.')).toBeVisible();

    await page.locator('#pays').selectOption('Sénégal');
    await expect(page.getByText('Indiquez le pays du siège.')).toHaveCount(0);
  });
});

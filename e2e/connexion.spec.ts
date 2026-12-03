import { expect, test } from '@playwright/test';
import { simuler } from './outils';

/** Point 13 — connexion en deux étapes (mot de passe, puis code reçu par email). */
test.describe('Connexion candidat', () => {
  test('champs obligatoires signalés', async ({ page }) => {
    await simuler(page);
    await page.goto('/connexion');
    await page.getByRole('button', { name: /Se connecter/ }).click();
    await expect(page.getByText('Le mot de passe est obligatoire.')).toBeVisible();
  });

  test('mot de passe incorrect : message de l’API affiché', async ({ page }) => {
    await simuler(page, { 'POST /api/login': { statut: 401, corps: { error: 'Email ou mot de passe incorrect' } } });
    await page.goto('/connexion');
    await page.locator('#email').fill('candidat@exemple.test');
    await page.locator('#userpassword').fill('MauvaisMotDePasse');
    await page.getByRole('button', { name: /Se connecter/ }).click();
    await expect(page.getByText('Email ou mot de passe incorrect')).toBeVisible();
  });

  test('mot de passe correct -> code -> espace candidat', async ({ page }) => {
    let corpsConnexion: Record<string, unknown> = {};
    await simuler(page, {
      'POST /api/login': (route) => {
        corpsConnexion = route.request().postDataJSON();
        return { statut: 202, corps: { otp_requis: true, challenge: 'defi-test', email_masque: 'c***@exemple.test', expire_dans: 600, renvoi_dans: 60 } };
      },
      'POST /api/login/otp/verifier': {
        access_token: 'jeton-test', token_type: 'bearer', expires_in: 3600, role: 'etudiant', email: 'candidat@exemple.test',
      },
    });
    await page.goto('/connexion');
    await page.locator('#email').fill('candidat@exemple.test');
    await page.locator('#userpassword').fill('MotDePasse123');
    await page.getByRole('button', { name: /Se connecter/ }).click();

    await expect(page).toHaveURL(/\/verification/);
    expect(corpsConnexion['espace']).toBe('candidat');
    await expect(page.getByText('c***@exemple.test')).toBeVisible();

    // Saisie du code : une case par chiffre
    await page.locator('input[inputmode="numeric"]').first().click();
    await page.keyboard.type('123456');
    await expect(page).toHaveURL(/dashboardetudiant/, { timeout: 10_000 });
  });
});

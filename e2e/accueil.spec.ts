import { expect, Page, test } from '@playwright/test';
import { simuler } from './outils';

/** Sur mobile, les boutons langue et thème sont dans le menu : on l'ouvre d'abord. */
async function bouton(page: Page, isMobile: boolean, nom: string) {
  if (isMobile) {
    const menu = page.getByRole('button', { name: /^(Menu)$/ });
    if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
    return page.locator('#menu-mobile').getByRole('button', { name: nom });
  }
  return page.getByRole('button', { name: nom }).first();
}

/** Point 13 — page d'accueil : contenu, offres, filtres, langue et thème. */
test.describe('Accueil', () => {
  test('affiche les textes du site et les offres', async ({ page }) => {
    const inconnus = await simuler(page);
    await page.goto('/');

    await expect(page.locator('#titre-principal')).toContainText('Trouvez votre stage.');
    await expect(page.getByText('Stage développeur Angular').first()).toBeVisible();
    await expect(page.getByText('Comptable junior').first()).toBeVisible();
    expect(inconnus, `Appels API non simulés : ${inconnus.join(', ')}`).toEqual([]);
  });

  test('filtre les offres par mot-clé', async ({ page }) => {
    await simuler(page);
    await page.goto('/');
    await page.locator('#stages').scrollIntoViewIfNeeded();

    const motCle = page.getByPlaceholder(/Angular, comptabilité/);
    await motCle.fill('comptab');
    await expect(page.getByText('Comptable junior').first()).toBeVisible();
    await expect(page.locator('#stages').getByText('Stage développeur Angular')).toHaveCount(0);
  });

  test('passe en anglais puis revient en français', async ({ page, isMobile }) => {
    await simuler(page);
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Se connecter' }).first()).toBeAttached();

    await (await bouton(page, isMobile, 'Changer de langue')).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeAttached();

    await (await bouton(page, isMobile, 'Change language')).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });

  test('mode sombre appliqué et conservé après rechargement', async ({ page, isMobile }) => {
    await simuler(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'clair');

    await (await bouton(page, isMobile, 'Passer en mode sombre')).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'sombre');
    await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'sombre');
  });

  test('page inconnue : 404', async ({ page }) => {
    await simuler(page);
    await page.goto('/cette-page-n-existe-pas');
    await expect(page.getByText('Page introuvable')).toBeVisible();
  });
});

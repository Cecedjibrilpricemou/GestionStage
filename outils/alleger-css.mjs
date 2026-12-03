/**
 * Point 11 — allègement des feuilles de style tierces.
 *
 * Bootstrap (233 ko), Remix Icon (105 ko) et le thème de base étaient livrés en entier
 * alors que l'application n'en utilise qu'une petite partie. Ce script ne garde que
 * les règles dont les classes apparaissent dans le code (src/**\/*.html, *.ts, index.html)
 * et écrit les versions allégées à côté des originaux (*.allege.css), chargées par angular.json.
 *
 *   npm run css:alleger            régénère les fichiers après l'ajout d'une classe ou d'une icône
 *   npm run css:verifier           (CI) échoue si les fichiers ne sont plus à jour
 *
 * Les classes construites par concaténation ('text-bg-' + x) ne sont pas détectées :
 * écrire les noms de classe en entier dans le code, ou les ajouter à LISTE_BLANCHE.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { PurgeCSS } from 'purgecss';

const DOSSIER = 'src/assets/css';
const FICHIERS = ['bootstrap.min.css', 'remixicon.css', 'style.min.css'];

/** Classes ajoutées hors du code Angular (aucune pour l'instant) */
const LISTE_BLANCHE = {
  standard: ['html', 'body', ':root', 'visually-hidden', 'visually-hidden-focusable'],
  // Thème sombre de Bootstrap (attribut posé par ThemeService et le script d'index.html)
  greedy: [/data-bs-theme/],
};

const verifier = process.argv.includes('--verifier');

const resultats = await new PurgeCSS().purge({
  content: ['src/**/*.html', 'src/**/*.ts', 'src/index.html'],
  // Le dictionnaire anglais contient du texte, pas des classes : il ne doit pas élargir le résultat
  skippedContentGlobs: ['src/app/shared/preferences/en.ts'],
  css: FICHIERS.map((f) => `${DOSSIER}/${f}`),
  safelist: LISTE_BLANCHE,
  // Variables CSS (--bs-*) et @font-face conservées : elles servent au thème
  variables: false,
  fontFace: false,
  keyframes: true,
  rejected: false,
});

let differences = 0;
for (const r of resultats) {
  let css = r.css;
  // Remix Icon : formats modernes seulement (woff2, woff) ; les autres ne sont plus téléchargés par aucun navigateur actuel
  if (r.file?.endsWith('remixicon.css')) {
    css = css.replace(/src:url\('\.\.\/font\/remixicon\.eot'\);/, '')
      .replace(/src:url\('\.\.\/font\/remixicon\.eot'\) format\('embedded-opentype'\),/, 'src:')
      .replace(/,url\('\.\.\/font\/remixicon\.ttf'\) format\('truetype'\),url\('\.\.\/font\/remixicon\.svg'\) format\('svg'\)/, '');
  }
  const entete = `/* Généré par outils/alleger-css.mjs à partir de ${r.file?.split(/[\\/]/).pop()} — ne pas modifier à la main */\n`;
  const sortie = r.file.replace(/\.css$/, '').replace(/\.min$/, '') + '.allege.css';
  const contenu = entete + css.trim() + '\n';
  if (verifier) {
    const actuel = await readFile(sortie, 'utf8').catch(() => '');
    if (actuel.replace(/\r\n/g, '\n') !== contenu) {
      differences++;
      console.error(`✗ ${sortie} n'est plus à jour : lancez « npm run css:alleger » et commitez le résultat.`);
    }
  } else {
    await writeFile(sortie, contenu);
    const avant = (await readFile(r.file, 'utf8')).length;
    console.log(`${sortie} : ${(avant / 1024).toFixed(0)} ko -> ${(contenu.length / 1024).toFixed(0)} ko`);
  }
}
if (verifier) {
  if (differences) process.exit(1);
  console.log('✓ Feuilles de style allégées à jour.');
}

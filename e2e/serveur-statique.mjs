/**
 * Point 13 — serveur des tests navigateur : sert le build (dist/myfront/browser)
 * sans rendu serveur, avec repli sur index.csr.html pour les routes Angular.
 * Les appels /api sont interceptés par Playwright (e2e/outils.ts) : aucun
 * backend ni base de données n'est nécessaire.
 *
 * Usage : node e2e/serveur-statique.mjs [port]   (après « ng build »)
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const racine = resolve('dist/myfront/browser');
const port = Number(process.argv[2] ?? process.env.PORT ?? 4300);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain',
};

async function fichier(chemin) {
  try {
    const infos = await stat(chemin);
    return infos.isFile() ? chemin : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
  // Pas de sortie de la racine (../)
  const demande = normalize(join(racine, url));
  const cible = (demande.startsWith(racine) && (await fichier(demande))) || join(racine, 'index.csr.html');
  try {
    const contenu = await readFile(cible);
    res.writeHead(200, { 'Content-Type': types[extname(cible)] ?? 'application/octet-stream' });
    res.end(contenu);
  } catch {
    res.writeHead(500).end('Build introuvable : lancez « npx ng build » avant les tests.');
  }
}).listen(port, '127.0.0.1', () => console.log(`Tests navigateur : http://127.0.0.1:${port}`));

/**
 * Construit le site dans dist/ : toute l'app tient dans un seul index.html.
 * Sur un réseau lent, un fichier arrive bien plus vite que quarante petits.
 */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const COPIED = ['manifest.webmanifest', 'sw.js', 'icon.png', 'strokes', 'courses.json'];

async function bundle(entry, options = {}) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    write: false,
    charset: 'utf8',
    target: 'es2022',
    ...options,
  });
  return result.outputFiles[0].text;
}

const styles = (html) =>
  [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);

/** Remplace par une fonction : le code contient des « $ » que replace() interpréterait. */
const replaceOnce = (text, pattern, value) => {
  if (!pattern.test(text)) throw new Error(`Introuvable dans index.html : ${pattern}`);
  return text.replace(pattern, () => value);
};

/** Change dès que le contenu change : l'app sait ainsi qu'elle doit se mettre à jour. */
const fingerprint = (content) => createHash('sha256').update(content).digest('hex').slice(0, 16);

async function buildPage() {
  const source = await readFile('index.html', 'utf8');
  const css = await Promise.all(
    styles(source).map((path) => bundle(path, { loader: { '.woff2': 'dataurl' } })),
  );
  const library = await readFile('vendor/hanzi-writer.min.js', 'utf8');
  const app = await bundle('js/main.js', { format: 'esm' });

  let page = source
    .replace(/\s*<link rel="(stylesheet|modulepreload)"[^>]*>/g, '')
    .replace(/\s*<!-- Tous les modules[\s\S]*?-->/, '');
  page = replaceOnce(page, /<\/head>/, `<style>${css.join('')}</style></head>`);
  page = replaceOnce(page, /<script src="vendor[^>]*><\/script>/, `<script>${library}</script>`);
  return replaceOnce(
    page,
    /<script type="module"[^>]*><\/script>/,
    `<script type="module">${app}</script>`,
  );
}

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
const page = await buildPage();
const version = { page: fingerprint(page), courses: fingerprint(await readFile('courses.json')) };
const tag = `<meta name="version" content="${version.page}">`;
await writeFile('dist/index.html', replaceOnce(page, /<\/title>/, `</title>${tag}`));
await writeFile('dist/version.json', JSON.stringify(version));
await Promise.all(COPIED.map((path) => cp(path, `dist/${path}`, { recursive: true })));

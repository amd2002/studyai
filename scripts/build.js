/** Copie les fichiers du site dans dist/. L'app n'a pas besoin de compilation. */
import { cp, mkdir, rm } from 'node:fs/promises';

const SITE = ['index.html', 'manifest.webmanifest', 'sw.js', 'icon.png', 'css', 'fonts', 'js', 'strokes', 'vendor'];

await rm('dist', { recursive: true, force: true });
await mkdir('dist');
await Promise.all(SITE.map((path) => cp(path, `dist/${path}`, { recursive: true })));

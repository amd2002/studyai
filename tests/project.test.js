import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

test('index.html précharge tous les modules', () => {
  const page = readFileSync('index.html', 'utf8');
  const modules = readdirSync('js', { recursive: true }).filter((file) => file.endsWith('.js'));
  for (const file of modules) assert.ok(page.includes(`js/${file.replaceAll('\\', '/')}"`), file);
});

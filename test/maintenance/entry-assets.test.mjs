import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Pages HTML loads the emitted bootstrap, scripts, styles and fonts', () => {
  const dist = new URL('../../frontend-dist/', import.meta.url);
  const html = readFileSync(new URL('index.html', dist), 'utf8');
  const files = new Set(readdirSync(dist, { recursive: true }).map(file => file.replaceAll('\\', '/')));
  const references = [...html.matchAll(/(?:src=|href=|url\()["']?\/([\w./-]+\.(?:js|css|woff2|ttf|svg))\b/g)];
  for (const type of ['js', 'css']) {
    assert.ok(references.some(([, path]) => path.startsWith('entry/') && path.endsWith('.' + type)),
      'Missing entry loader ' + type);
  }
  for (const [, path] of references) assert.ok(files.has(path), 'Missing asset ' + path);
});

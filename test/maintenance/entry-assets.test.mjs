import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { return404, returnBlockImg, returnWhiteListImg } from '../../functions/file/fileTools.js';

test('Pages HTML loads the emitted bootstrap, scripts, styles and fonts', () => {
  const dist = new URL('../../frontend-dist/', import.meta.url);
  const html = readFileSync(new URL('index.html', dist), 'utf8');
  const files = new Set(readdirSync(dist, { recursive: true }).map(file => file.replaceAll('\\', '/')));
  const references = [...html.matchAll(/(?:src=|href=|url\()["']?\/([\w./-]+\.(?:js|css|woff2|ttf|svg|png))\b/g)];
  for (const type of ['js', 'css']) {
    assert.ok(references.some(([, path]) => path.startsWith('entry/') && path.endsWith('.' + type)),
      'Missing entry loader ' + type);
  }
  for (const [, path] of references) assert.ok(files.has(path), 'Missing asset ' + path);
});

for (const [handler, file, status] of [
  [return404, '404.png', 404],
  [returnBlockImg, 'BlockImg.png', 403],
  [returnWhiteListImg, 'WhiteListOn.png', 403],
]) {
  test(`unavailable file responses serve the built ${file} with the expected status and format`, async t => {
    const url = new URL('https://img.example/file/unavailable');
    const png = readFileSync(new URL('../../frontend-dist/static/media/' + file, import.meta.url));
    t.mock.method(globalThis, 'fetch', async target => {
      assert.equal(target, `${url.origin}/static/media/${file}`);
      return new Response(png);
    });
    const response = await handler(url);
    assert.equal(response.status, status);
    assert.equal(response.headers.get('content-type'), 'image/png');
    const body = Buffer.from(await response.arrayBuffer());
    assert.equal(body.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(body.equals(png));
  });
}

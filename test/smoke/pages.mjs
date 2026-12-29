import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Miniflare } from 'miniflare';

const scriptPath = process.argv[2];
assert.ok(scriptPath, 'Pass the compiled Pages Functions index.js path.');
const image = await readFile(new URL('../../frontend-dist/lunar/dawn.webp', import.meta.url));
const primary = 'https://img.suzijay.com';
const legacy = 'https://img.lunalbl.com';
const hosts = [primary, legacy];

for (const db of ['D1', 'KV']) {
    const authCode = randomUUID();
    const password = randomUUID();
    const mf = new Miniflare({
        scriptPath,
        modules: true,
        compatibilityDate: '2026-07-08',
        ...(db === 'D1' ? { d1Databases: ['img_d1'] } : { kvNamespaces: ['img_url'] }),
        r2Buckets: ['img_r2'],
        bindings: { AUTH_CODE: authCode, BASIC_USER: 'test-admin', BASIC_PASS: password },
        outboundService: () => new Response('External requests disabled', { status: 503 }),
    });
    const request = (host, path, init) => mf.dispatchFetch(host + path, { ...init, redirect: 'manual' });
    async function login(host, path, credentials) {
        const response = await request(host, path, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials),
        });
        assert.equal(response.status, 200, path);
        const cookie = response.headers.get('set-cookie');
        assert.ok(cookie, path);
        return cookie.split(';')[0];
    }

    try {
        for (const host of hosts) {
            const session = await request(host, '/api/auth/sessionCheck');
            assert.equal(session.status, 200);
            const status = await session.json();
            assert.equal(status.userRequired, true);
            assert.equal(status.adminRequired, true);
            assert.equal(status.valid, false);
            assert.equal((await request(host, '/api/manage/list')).status, 401);
        }
        const user = await login(primary, '/api/auth/login', { authCode });
        assert.equal((await request(primary, '/api/manage/list', { headers: { Cookie: user } })).status, 401);
        const form = new FormData();
        form.append('file', new File([image], 'dawn.webp', { type: 'image/webp' }));
        const path = '/upload?uploadChannel=cfr2&returnFormat=full&uploadFolder=blog/qa&autoRetry=false';
        // Encode multipart once so both requests use the same boundary and bytes.
        const packet = new Request(primary + path, { method: 'POST', body: form });
        const body = Buffer.from(await packet.arrayBuffer());
        const headers = { 'Content-Type': packet.headers.get('content-type') };
        assert.equal((await request(primary, path, { method: 'POST', body, headers })).status, 401);
        const response = await request(primary, path, { method: 'POST', body, headers: { ...headers, Cookie: user } });
        assert.equal(response.status, 200, db + ' upload');
        const [file] = await response.json();
        const url = new URL(file.publicUrl || file.src);
        assert.equal(url.origin, primary);
        assert.match(url.pathname, /^\/file\/blog\/qa\//);
        for (const host of hosts) {
            const download = await request(host, url.pathname, { headers: { Referer: 'https://lunalbl.com/' } });
            assert.equal(download.status, 200);
            assert.deepEqual(Buffer.from(await download.arrayBuffer()), image);
        }
        const admin = await login(legacy, '/api/auth/adminLogin', { username: 'test-admin', password });
        assert.equal((await request(legacy, '/api/manage/list', { headers: { Cookie: admin } })).status, 200);
        console.log(db, 'passed Pages authentication, isolated upload and dual-domain image checks.');
    } finally {
        await mf.dispose();
    }
}

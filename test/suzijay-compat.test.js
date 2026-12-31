import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext } from './helpers/context.js';
import { png } from './helpers/files.js';
import { loadFunction } from './helpers/loadFunction.js';
import { managementFixture } from './helpers/management.js';
import { onRequest as manage } from '../functions/api/manage/_middleware.js';
import * as userAuth from '../functions/utils/auth/userAuth.js';
import * as authCore from '../functions/utils/auth/authCore.js';
import * as config from '../functions/utils/sysConfig.js';
import * as transforms from '../functions/file/imageTransform.js';
import { resolveHuggingFaceCredentials } from '../functions/utils/metadata/channelCredentials.js';
import { HuggingFaceAPI } from '../functions/utils/storage/huggingfaceAPI.js';

const origins = ['https://img.lunalbl.com', 'https://img.suzijay.com'];
const blogFolder = 'blog/2026/12/100024';

describe('SuziJay image links across domains', () => {
    let env, upload, read, remove, objects;

    beforeEach(async () => {
        const fixture = await managementFixture();
        objects = new Map();
        env = {
            img_url: fixture.db,
            HF_TOKEN: 'fixture', HF_REPO: 'fixture/photos',
            BASIC_USER: 'fixture', BASIC_PASS: 'fixture', AUTH_CODE: 'fixture',
        };
        await fixture.db.put('manage@sysConfig@security', JSON.stringify({
            apiTokens: { tokens: {
                blog: { token: 'blog-client', permissions: ['upload', 'delete'] },
                editor: { token: 'upload-only', permissions: ['upload'] },
            } },
        }));

        // Keep the real channel selection and file metadata. No provider requests leave the fixture.
        const dependencies = {
            ...fixture.mocks, ...config, ...userAuth, ...authCore, ...transforms,
            ...await loadFunction('functions/file/fileTools.js', {}, { fetch: async () => new Response('blocked') }),
            ...await loadFunction('functions/upload/uploadTools.js', { ...fixture.mocks, analyzeUploadedImage: async () => {} }),
            ...await loadFunction('functions/utils/fileExpiryService.js', config),
            resolveHuggingFaceCredentials,
            HuggingFaceAPI: class extends HuggingFaceAPI {
                async uploadFile(file, path) {
                    objects.set(path, await file.arrayBuffer());
                    return { success: true };
                }
                async deleteFile(path) { return objects.delete(path); }
            },
        };
        upload = await loadFunction('functions/upload/index.js', dependencies);
        read = await loadFunction('functions/file/[[path]].js', dependencies, {
            fetch: async url => {
                const path = url.split('/resolve/main/')[1];
                return objects.has(path) ? new Response(objects.get(path)) : new Response(null, { status: 404 });
            },
        });
        remove = await loadFunction('functions/api/manage/delete/[[path]].js', dependencies);
    });

    async function post(origin, token) {
        const body = new FormData();
        body.set('file', new File([png()], 'cover.png', { type: 'image/png' }));
        const query = new URLSearchParams({
            uploadChannel: 'huggingface', returnFormat: 'full', uploadNameType: 'short',
            uploadFolder: blogFolder, autoRetry: 'false',
        });
        const ctx = createContext(`${origin}/upload?${query}`, {
            env, method: 'POST', body, headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const response = await upload.onRequest(ctx);
        await Promise.all(ctx.backgroundTasks);
        return response;
    }

    function get(origin, id, query = '') {
        return read.onRequest(createContext(`${origin}/file/${id}${query}`, {
            env, params: { path: id.split('/') }, headers: { Referer: 'https://www.lunalbl.com/' },
        }));
    }

    function del(origin, id, token) {
        const ctx = createContext(`${origin}/api/manage/delete/${id}`, {
            env, params: { path: id.split('/') }, method: 'DELETE',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        return manage[0]({ ...ctx, next: () => manage[1]({ ...ctx, next: () => remove.onRequest(ctx) }) });
    }

    for (const origin of origins) {
        it(`keeps the blog upload response on ${origin} and resolves one file across both hosts`, async () => {
            assert.equal((await post(origin)).status, 401);
            assert.equal(objects.size, 0);
            const response = await post(origin, 'blog-client');
            assert.equal(response.status, 200);
            const [result] = await response.json();
            const url = new URL(result.publicUrl || result.src);
            assert.equal(url.origin, origin);
            assert.match(url.pathname, /^\/file\/blog\/2026\/12\/100024\/[a-zA-Z0-9]+\.png$/);
            const id = url.pathname.slice('/file/'.length);
            assert.equal((await del(origin, id)).status, 401);
            assert.equal((await del(origin, id, 'upload-only')).status, 401);
            for (const host of origins) {
                const image = await get(host, id);
                assert.equal(image.status, 200);
                assert.equal(image.headers.get('Content-Type'), 'image/png');
                assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png());
            }
            const deleted = await del(origin, id, 'blog-client');
            assert.equal(deleted.status, 200);
            assert.deepEqual(await deleted.json(), { success: true, fileId: id, existed: true });
            assert.equal(objects.size, 0);
            for (const host of origins) assert.equal((await get(host, id)).status, 404);
        });
    }

    it('serves the Globalping alias from the real file only on the current domain', async () => {
        const id = 'HMzmCUK1.webp';
        const alias = 'globalping-suzijay.webp';
        const primary = 'https://img.suzijay.com';
        const bytes = await readFile(new URL('../frontend-dist/lunar/dawn.webp', import.meta.url));
        objects.set(id, bytes);
        await env.img_url.put(id, '', { metadata: {
            Channel: 'HuggingFace', ChannelName: 'HuggingFace_env', HfFilePath: id, FileType: 'image/webp',
        } });
        const sample = await read.onRequest(createContext(primary + '/file/' + alias, {
            env, params: { path: [alias] },
        }));
        assert.equal(sample.status, 200);
        assert.equal(sample.headers.get('Content-Type'), 'image/webp');
        assert.deepEqual(Buffer.from(await sample.arrayBuffer()), bytes);
        assert.equal((await get(primary, alias, '?from=admin')).status, 401);
        assert.equal((await get('https://img.lunalbl.com', alias)).status, 404);
        assert.equal((await get(primary, 'folder/' + alias)).status, 404);
        assert.equal((await get(primary, id)).status, 200);
        await env.img_url.delete(id);
        assert.equal((await get(primary, alias)).status, 404);
    });

    it('keeps historical Typora links public while rejecting unauthenticated admin previews', async () => {
        const id = 'typora/2026/12/photo.png';
        const path = 'archive/photo.png';
        objects.set(path, png());
        await env.img_url.put(id, '', { metadata: {
            Channel: 'HuggingFace', ChannelName: 'HuggingFace_env', HfFilePath: path, FileType: 'image/png',
        } });
        for (const host of origins) {
            const image = await get(host, id);
            assert.equal(image.status, 200);
            assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png());
            const preview = await get(host, id, '?from=admin');
            assert.equal(preview.status, 401);
            assert.match(preview.headers.get('Cache-Control'), /no-store/);
        }
    });
});

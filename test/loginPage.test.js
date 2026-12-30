import assert from 'node:assert/strict';
import { onRequest as savePage, getPageConfig } from '../functions/api/manage/sysConfig/page.js';
import { onRequest as userConfig } from '../functions/api/userConfig.js';
import { memoryDatabase } from './helpers/loadFunction.js';

describe('login page preferences', () => {
    it('keeps the original background keys and enables switching on existing installations', async () => {
        const db = memoryDatabase();
        await db.put('manage@sysConfig@page', JSON.stringify({ config: [
            { id: 'loginBkImg', value: '["/upload.webp"]' },
            { id: 'adminLoginBkImg', value: 'bing' },
        ] }));
        const env = { img_url: db };
        const { config } = await getPageConfig(db, env);
        const login = config.filter(item => item.category === '登录页');
        assert.deepEqual(login.map(item => item.id), [
            'loginTitle', 'adminLoginTitle', 'loginBkImg', 'adminLoginBkImg', 'showLoginSwitch',
        ]);
        const prefs = await (await userConfig({ env })).json();
        assert.equal(prefs.showLoginSwitch, true);
        assert.equal(prefs.loginTitle, undefined);
        assert.equal(prefs.adminLoginTitle, undefined);
        assert.deepEqual(prefs.loginBkImg, ['/upload.webp']);
        assert.equal(prefs.adminLoginBkImg, 'bing');
    });

    it('persists hidden switching and treats custom titles as plain text, even when they look like JSON', async () => {
        const env = { img_url: memoryDatabase(), USER_CONFIG: JSON.stringify({ showLoginSwitch: true }) };
        const config = [
            { id: 'loginTitle', value: '  123  ' },
            { id: 'adminLoginTitle', value: 'false' },
            { id: 'loginBkImg', value: '["/a.webp","/b.webp"]' },
            { id: 'adminLoginBkImg', value: 'https://img.test/admin.webp' },
            { id: 'showLoginSwitch', value: false },
        ];
        const request = new Request('https://img.test/api/manage/sysConfig/page', {
            method: 'POST', body: JSON.stringify({ config }),
        });
        assert.equal((await savePage({ request, env })).status, 200);
        const prefs = await (await userConfig({ env })).json();
        assert.equal(prefs.loginTitle, '123');
        assert.equal(prefs.adminLoginTitle, 'false');
        assert.equal(prefs.showLoginSwitch, false);
        assert.deepEqual(prefs.loginBkImg, ['/a.webp', '/b.webp']);
        assert.equal(prefs.adminLoginBkImg, 'https://img.test/admin.webp');
    });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import i18n, { setLocale } from '@/locales';
import StatusPage from '@/views/StatusPage.vue';
import FileCard from '@/components/dashboard/FileCard.vue';
import FloatingSaveButton from '@/components/FloatingSaveButton.vue';
import { mountTemplate } from './helpers/renderTemplate';

vi.mock('@vueuse/head', () => ({ useHead: vi.fn() }));
vi.mock('@/mixins/backgroundManager', () => ({ default: { methods: { initializeBackground() {} } } }));
vi.mock('@/components/StudioNav.vue', () => ({ default: {} }));

let view;
afterEach(() => {
    view?.unmount();
    view = undefined;
    i18n.global.locale = 'zh-CN';
    localStorage.clear();
    document.getElementById('settings-save')?.remove();
});

describe('Lunar workspace', () => {
    it('uses singular and plural counts with the dashboard translation arguments', () => {
        setLocale('en');
        const total = (key, count) => i18n.global.t(key, { count });
        expect(total('dashboard.totalPages', 1)).toBe('1 page');
        expect(total('dashboard.totalPages', 2)).toBe('2 pages');
        expect(total('dashboard.totalFiles', 0)).toBe('0 files');
        expect(total('publicBrowse.fileCount', 1)).toBe('1 file');
        expect(total('batchTag.selectedFiles', 1)).toBe('1 file selected');
        expect(total('uploadHistory.totalRecords', 1)).toBe('1 record');
    });

    it.each([
        ['notFound', 'accessPage.notFound'],
        ['blocked', 'accessPage.blocked'],
        ['whitelist', 'whitelist'],
    ])('translates the %s page using the configured i18n mode', async (kind, key) => {
        view = mountTemplate(StatusPage, 'src/views/StatusPage.vue', {
            props: { kind },
            t: name => i18n.global.t(name),
        });
        const original = view.find('h1').textContent;
        expect(original).toBe(i18n.global.t(key + '.title'));
        expect(view.find('p').textContent).toBe(i18n.global.t(key + '.description'));
        setLocale('en');
        await nextTick();
        expect(view.find('h1').textContent).not.toBe(original);
        expect(view.find('p').textContent).toBe(i18n.global.t(key + '.description'));
    });

    it('opens image preview from the keyboard and keeps file details separate', () => {
        const onPreview = vi.fn();
        const onDetail = vi.fn();
        view = mountTemplate(FileCard, 'src/components/dashboard/FileCard.vue', {
            props: {
                item: { name: 'gallery/dawn.webp', metadata: { FileType: 'image/webp' } },
                fileLink: '/file/gallery/dawn.webp', onPreview, onDetail,
            },
        });
        const image = view.find('[role="button"][tabindex="0"]');
        expect(image.getAttribute('aria-label')).toContain('dawn.webp');
        for (const key of ['Enter', ' ']) {
            image.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        }
        expect(onPreview).toHaveBeenCalledTimes(2);
        expect(onDetail).not.toHaveBeenCalled();
        view.find('button.file-name').click();
        expect(onDetail).toHaveBeenCalledOnce();
    });

    it('keeps one accessible save action in the settings toolbar and blocks duplicate saves', async () => {
        const target = document.createElement('div');
        target.id = 'settings-save';
        document.body.appendChild(target);
        const onClick = vi.fn();
        view = mountTemplate({
            ...FloatingSaveButton, inject: { settingsToolbar: { default: true } },
        }, 'src/components/FloatingSaveButton.vue', {
            props: { dirty: true, onClick },
        });
        await nextTick();
        const button = target.querySelector('button');
        expect(button.getAttribute('aria-label')).toBe('floatingSave.save');
        button.click();
        view.props.loading = true;
        await nextTick();
        expect(button.disabled).toBe(true);
        button.click();
        expect(onClick).toHaveBeenCalledOnce();
    });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import Login from '@/views/Login.vue';
import AdminLogin from '@/views/AdminLogin.vue';
import axios from '@/utils/axios';
import { mountTemplate } from './helpers/renderTemplate';

vi.mock('@/utils/axios', () => ({ default: { post: vi.fn() } }));

let view;
afterEach(() => {
    view?.unmount();
    view = undefined;
    axios.post.mockReset();
});

function openLogin(admin, redirectedFrom) {
    const globals = {
        $route: { redirectedFrom },
        $router: { replace: vi.fn() },
        $store: { commit: vi.fn() },
        $message: { error: vi.fn() },
    };
    view = mountTemplate(admin ? AdminLogin : Login, admin ? 'src/views/AdminLogin.vue' : 'src/views/Login.vue', { globals });
    return globals;
}

describe('SuziJay sign-in', () => {
    it('opens the upload workspace only after the server accepts the access code', async () => {
        const { $router, $message, $store } = openLogin(false);
        axios.post.mockResolvedValueOnce({ data: '<html>Proxy error</html>' });
        await view.vm.handleLogin({ password: 'invalid' });
        expect($message.error).toHaveBeenCalledOnce();
        expect($store.commit).not.toHaveBeenCalled();
        expect($router.replace).not.toHaveBeenCalled();
        axios.post.mockResolvedValueOnce({ data: 'Login success' });
        await view.vm.handleLogin({ password: 'upload' });
        expect($router.replace).toHaveBeenCalledExactlyOnceWith('/');
    });

    it.each([
        [{ name: 'systemConfig', fullPath: '/systemConfig#status' }, '/systemConfig#status'],
        [{ name: 'systemConfig', fullPath: '/systemConfig#upload' }, '/systemConfig#upload'],
        [{ name: 'customerConfig', fullPath: '/customerConfig' }, '/customerConfig'],
        [{ name: 'publicBrowse', fullPath: '/browse' }, '/dashboard'],
        [undefined, '/dashboard'],
    ])('resumes the requested admin view after sign-in (%j)', async (from, destination) => {
        const { $router } = openLogin(true, from);
        axios.post.mockResolvedValueOnce({ data: { success: true } });
        await view.vm.handleLogin({ username: 'test', password: 'local' });
        expect($router.replace).toHaveBeenCalledExactlyOnceWith(destination);
    });
});

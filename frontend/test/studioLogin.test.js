import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick, reactive } from 'vue';
import Login from '@/views/Login.vue';
import BaseLogin from '@/components/BaseLogin.vue';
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
        $route: reactive({ name: admin ? 'adminLogin' : 'login', redirectedFrom }),
        $router: { replace: vi.fn() },
        $store: { commit: vi.fn() },
        $message: { error: vi.fn() },
    };
    view = mountTemplate(Login, 'src/views/Login.vue', { globals });
    return globals;
}

describe('SuziJay sign-in', () => {
    it('clears typed credentials when changing modes, but keeps them when translating labels', async () => {
        const onSubmit = vi.fn();
        view = mountTemplate(BaseLogin, 'src/components/BaseLogin.vue', {
            props: {
                title: 'Upload', isAdmin: false, fields: [{ key: 'password', label: 'Access code' }], onSubmit,
            },
            globals: { $store: { getters: { userConfig: {} } } },
        });
        view.vm.formData.password = 'upload-code';
        view.props.fields = [{ key: 'password', label: '上传认证码' }];
        await nextTick();
        view.vm.handleSubmit();
        expect(onSubmit).toHaveBeenLastCalledWith({ password: 'upload-code' });

        view.props.isAdmin = true;
        view.props.fields = [{ key: 'username' }, { key: 'password' }];
        await nextTick();
        view.vm.handleSubmit();
        expect(onSubmit).toHaveBeenLastCalledWith({});
        view.vm.formData.username = 'studio';
        view.vm.formData.password = 'admin-secret';
        view.props.isAdmin = false;
        view.props.fields = [{ key: 'password' }];
        await nextTick();
        view.vm.handleSubmit();
        expect(onSubmit).toHaveBeenLastCalledWith({});
    });

    it('switches locally and follows direct navigation to either login URL', async () => {
        const { $router, $route } = openLogin(false);
        expect(view.vm.loginFields.map(field => field.label)).toEqual(['studio.access']);
        view.vm.switchMode(true);
        expect(view.vm.loginFields.map(field => field.label)).toEqual(['login.username', 'login.password']);
        view.vm.switchMode(false);
        expect($router.replace).not.toHaveBeenCalled();
        $route.name = 'adminLogin';
        await nextTick();
        expect(view.vm.isAdmin).toBe(true);
        $route.name = 'login';
        await nextTick();
        expect(view.vm.isAdmin).toBe(false);
    });

    it('submits only the credentials of the selected mode and reports the matching 401 error', async () => {
        const { $router, $message, $store } = openLogin(false);
        axios.post.mockRejectedValue({ response: { status: 401 } });
        view.vm.switchMode(true);
        await view.vm.handleLogin({ username: 'studio', password: 'admin' });
        expect(axios.post).toHaveBeenLastCalledWith('/api/auth/adminLogin', { username: 'studio', password: 'admin' });
        expect($message.error).toHaveBeenLastCalledWith('login.adminFailed');
        view.vm.switchMode(false);
        await view.vm.handleLogin({ username: 'stale', password: 'upload' });
        expect(axios.post).toHaveBeenLastCalledWith('/api/auth/login', { authCode: 'upload' });
        expect($message.error).toHaveBeenLastCalledWith('login.failed');
        expect($store.commit).not.toHaveBeenCalled();
        expect($router.replace).not.toHaveBeenCalled();
    });

    it('blocks switching and duplicate submissions until the current request settles', async () => {
        const { $router, $store } = openLogin(true);
        axios.post.mockResolvedValueOnce({ data: 'Login success' });
        const pending = view.vm.handleLogin({ username: 'studio', password: 'admin' });
        view.vm.switchMode(false);
        const duplicate = view.vm.handleLogin({ password: 'upload' });
        expect(view.vm.isAdmin).toBe(true);
        expect(axios.post).toHaveBeenCalledTimes(1);
        await Promise.all([pending, duplicate]);
        expect($router.replace).not.toHaveBeenCalled();
        expect($store.commit).not.toHaveBeenCalled();
        view.vm.switchMode(false);
        expect(view.vm.isAdmin).toBe(false);
    });

    it('opens the upload workspace only after the server accepts the access code', async () => {
        const { $router, $message, $store } = openLogin(false);
        axios.post.mockResolvedValueOnce({ data: '<html>Proxy error</html>' });
        await view.vm.handleLogin({ password: 'invalid' });
        expect($message.error).toHaveBeenCalledOnce();
        expect($store.commit).not.toHaveBeenCalled();
        expect($router.replace).not.toHaveBeenCalled();
        axios.post.mockResolvedValueOnce({ data: 'Login success' });
        await view.vm.handleLogin({ password: 'upload' });
        expect($store.commit).toHaveBeenCalledExactlyOnceWith('setUserLoggedIn', true);
        expect($router.replace).toHaveBeenCalledExactlyOnceWith('/');
    });

    it.each([
        [{ name: 'systemConfig', fullPath: '/systemConfig#status' }, '/systemConfig#status'],
        [{ name: 'systemConfig', fullPath: '/systemConfig#upload' }, '/systemConfig#upload'],
        [{ name: 'customerConfig', fullPath: '/customerConfig' }, '/customerConfig'],
        [{ name: 'publicBrowse', fullPath: '/browse' }, '/dashboard'],
        [undefined, '/dashboard'],
    ])('resumes the requested admin view after sign-in (%j)', async (from, destination) => {
        const { $router, $store } = openLogin(true, from);
        view.vm.switchMode(false);
        view.vm.switchMode(true);
        axios.post.mockResolvedValueOnce({ data: { success: true } });
        await view.vm.handleLogin({ username: 'test', password: 'local' });
        expect($store.commit).toHaveBeenCalledExactlyOnceWith('setAdminLoggedIn', true);
        expect($router.replace).toHaveBeenCalledExactlyOnceWith(destination);
    });
});

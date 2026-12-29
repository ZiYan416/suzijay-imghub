<template>
    <BaseLogin
        :title="$t(isAdmin ? 'studio.administrator' : 'studio.signIn')"
        :fields="loginFields"
        :submit-text="$t('login.submit')"
        :is-admin="isAdmin"
        :loading="isLoading"
        @switch-mode="switchMode"
        @submit="handleLogin"
    />
</template>

<script>
import { requestErrorCode, requestErrorMessage } from '@/utils/requestError'
import axios from '@/utils/axios'
import BaseLogin from '@/components/BaseLogin.vue'

export default {
    data() {
        return {
            isLoading: false,
            isAdmin: this.$route.name === 'adminLogin'
        }
    },
    components: {
        BaseLogin
    },
    watch: {
        '$route.name'(name) {
            this.isAdmin = name === 'adminLogin';
        }
    },
    computed: {
        loginFields() {
            const password = {
                key: 'password',
                label: this.$t(this.isAdmin ? 'login.password' : 'studio.access'),
                placeholder: this.$t(this.isAdmin ? 'login.adminPasswordPlaceholder' : 'login.passwordPlaceholder'),
                type: 'password',
                autocomplete: this.isAdmin ? 'section-admin current-password' : 'section-upload current-password',
                showPassword: true,
                icon: 'Lock'
            };
            if (!this.isAdmin) return [password];
            return [
                {
                    key: 'username',
                    label: this.$t('login.username'),
                    placeholder: this.$t('login.usernamePlaceholder'),
                    type: 'text',
                    autocomplete: 'section-admin username',
                    icon: 'User'
                },
                password
            ];
        }
    },
    methods: {
        switchMode(isAdmin) {
            if (!this.isLoading) this.isAdmin = isAdmin;
        },
        async handleLogin({ username, password }) {
            if (this.isLoading) return;
            const { isAdmin } = this;
            this.isLoading = true;
            try {
                const response = isAdmin
                    ? await axios.post('/api/auth/adminLogin', { username, password })
                    : await axios.post('/api/auth/login', { authCode: password });
                const accepted = isAdmin ? response.data?.success === true : response.data === 'Login success';
                if (!accepted || requestErrorCode(response)) {
                    this.$message.error(requestErrorMessage({ response }, this.$t('request.INVALID_RESPONSE')));
                    return;
                }
                this.$store.commit(isAdmin ? 'setAdminLoggedIn' : 'setUserLoggedIn', true);
                if (!isAdmin) {
                    await this.$router.replace('/');
                    return;
                }
                const target = this.$route.redirectedFrom;
                const returnTo = ['dashboard', 'systemConfig', 'customerConfig'].includes(target?.name)
                    ? target.fullPath : '/dashboard';
                await this.$router.replace(returnTo);
            } catch (error) {
                const invalidCredentials = error.response && requestErrorCode(error.response) === 'AUTH_FAILED';
                this.$message.error(invalidCredentials
                    ? this.$t(isAdmin ? 'login.adminFailed' : 'login.failed')
                    : requestErrorMessage(error, this.$t('login.serverError')));
            } finally {
                this.isLoading = false;
            }
        }
    }
}
</script>

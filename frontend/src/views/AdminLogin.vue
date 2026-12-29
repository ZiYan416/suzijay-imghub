<template>
    <BaseLogin
        :title="$t('studio.administrator')"
        :fields="loginFields"
        :submit-text="$t('login.submit')"
        :is-admin="true"
        :loading="isLoading"
        @submit="handleLogin"
    />
</template>

<script>
import BaseLogin from '@/components/BaseLogin.vue';
import { requestErrorCode, requestErrorMessage } from '@/utils/requestError'
import axios from '@/utils/axios'

export default {
    data() {
        return {
            isLoading: false,
            loginFields: []
        }
    },
    components: {
        BaseLogin
    },
    created() {
        this.updateLoginFields();
    },
    watch: {
        '$i18n.locale'() {
            this.updateLoginFields();
        }
    },
    methods: {
        updateLoginFields() {
            this.loginFields = [
                {
                    key: 'username',
                    label: this.$t('login.username'),
                    placeholder: this.$t('login.usernamePlaceholder'),
                    type: 'text',
                    icon: 'User'
                },
                {
                    key: 'password',
                    label: this.$t('login.password'),
                    placeholder: this.$t('login.adminPasswordPlaceholder'),
                    type: 'password',
                    showPassword: true,
                    icon: 'Lock'
                }
            ];
        },
        async handleLogin(formData) {
            const { username, password } = formData;
            
            this.isLoading = true;
            
            try {
                const response = await axios.post('/api/auth/adminLogin', { username, password });
                if (response.data?.success !== true || requestErrorCode(response)) {
                    this.$message.error(requestErrorMessage({ response }, this.$t('request.INVALID_RESPONSE')));
                    return;
                }
                this.$store.commit('setAdminLoggedIn', true);
                const target = this.$route.redirectedFrom;
                const returnTo = ['dashboard', 'systemConfig', 'customerConfig'].includes(target?.name)
                    ? target.fullPath : '/dashboard';
                await this.$router.replace(returnTo);
            } catch (error) {
                const invalidCredentials = error.response && requestErrorCode(error.response) === 'AUTH_FAILED';
                this.$message.error(invalidCredentials
                    ? this.$t('login.adminFailed')
                    : requestErrorMessage(error, this.$t('login.serverError')));
            } finally {
                this.isLoading = false;
            }
        }
    }
}
</script>

<style scoped>
</style>

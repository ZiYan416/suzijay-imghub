<template>
    <BaseLogin
        :title="$t('studio.signIn')"
        :fields="loginFields"
        :submit-text="$t('login.submit')"
        :is-admin="false"
        :loading="isLoading"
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
                    key: 'password',
                    label: this.$t('studio.access'),
                    placeholder: this.$t('login.passwordPlaceholder'),
                    type: 'password',
                    showPassword: true,
                    icon: 'Lock'
                }
            ];
        },
        async handleLogin(formData) {
            const { password } = formData;
            
            this.isLoading = true;
            
            try {
                const response = await axios.post('/api/auth/login', { authCode: password });
                if (response.data !== 'Login success' || requestErrorCode(response)) {
                    this.$message.error(requestErrorMessage({ response }, this.$t('request.INVALID_RESPONSE')));
                    return;
                }
                this.$store.commit('setUserLoggedIn', true);
                await this.$router.replace('/');
            } catch (error) {
                const invalidCredentials = error.response && requestErrorCode(error.response) === 'AUTH_FAILED';
                this.$message.error(invalidCredentials
                    ? this.$t('login.failed')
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

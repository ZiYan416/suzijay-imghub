<template>
    <div class="login-page viewport-page">
        <main class="login-panel" :class="{ 'form-only': settings.wallpaperEnabled === false }">
            <LoginArtwork v-if="settings.wallpaperEnabled !== false" :key="isAdmin"
                :source="isAdmin ? settings.adminLoginBkImg : settings.loginBkImg"
                :interval="settings.bkInterval" :opacity="settings.bkOpacity" />
            <div class="access-panel">
                <StudioNav guest show-title />
                <form class="login-form" aria-labelledby="login-title" @submit.prevent="handleSubmit">
                    <h1 id="login-title" ref="heading" tabindex="-1">{{ loginTitle }}</h1>
                    <div :key="isAdmin" class="credentials">
                        <div v-for="field in fields" :key="field.key" class="input-container">
                            <label :for="field.key">{{ field.label }}</label>
                            <el-input :id="field.key" v-model="formData[field.key]" :name="isAdmin ? field.key : 'authCode'"
                                :placeholder="field.placeholder" :type="field.type || 'text'"
                                :show-password="field.showPassword" :disabled="loading"
                                :autocomplete="field.autocomplete"
                                :enterkeyhint="field.type === 'password' ? 'go' : 'next'" required />
                        </div>
                        <el-button type="primary" native-type="submit" class="submit" :loading="loading" :disabled="loading">
                            {{ submitText || $t('login.submit') }}
                        </el-button>
                    </div>
                    <button v-if="settings.showLoginSwitch !== false" class="switch-mode" type="button" :disabled="loading" @click="$emit('switch-mode', !isAdmin)">
                        {{ $t(isAdmin ? 'studio.switchToUpload' : 'studio.switchToAdmin') }}
                        <el-icon aria-hidden="true"><Right /></el-icon>
                    </button>
                </form>
            </div>
        </main>
    </div>
</template>

<script>
import LoginArtwork from '@/components/LoginArtwork.vue'
import StudioNav from '@/components/StudioNav.vue'

export default {
    name: 'BaseLogin',
    components: { LoginArtwork, StudioNav },
    props: {
        title: { type: String, required: true },
        fields: { type: Array, required: true },
        submitText: String,
        isAdmin: Boolean,
        loading: Boolean,
    },
    emits: ['submit', 'switch-mode'],
    data() {
        return { formData: {} }
    },
    computed: {
        settings() {
            return this.$store.getters.userConfig || {}
        },
        loginTitle() {
            const customTitle = this.isAdmin ? this.settings.adminLoginTitle : this.settings.loginTitle
            return customTitle || this.title
        },
    },
    watch: {
        isAdmin() {
            this.formData = {}
            this.$nextTick(() => this.$refs.heading.focus({ preventScroll: true }))
        },
    },
    methods: {
        handleSubmit() {
            if (!this.loading) this.$emit('submit', { ...this.formData })
        },
    },
}
</script>

<style scoped>
@font-face {
    font-family: "LXGW WenKai";
    src: url("../assets/fonts/LXGWWenKai-Login.woff2") format("woff2");
    font-display: swap;
}
.login-page,
.login-page :deep(button),
.login-page :deep(input),
:global(body:has(.login-page) :is(.el-dropdown-menu__item, .el-message__content)) {
    font-family: "LXGW WenKai", "Kaiti SC", KaiTi, var(--sj-serif);
}
.login-page {
    --ivory: var(--sj-text);
    --edge: clamp(16px, 4vw, 48px);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    place-items: center;
    padding: max(var(--edge), env(safe-area-inset-top)) max(var(--edge), env(safe-area-inset-right))
        max(var(--edge), env(safe-area-inset-bottom)) max(var(--edge), env(safe-area-inset-left));
    background: radial-gradient(ellipse at 30% 70%, color-mix(in srgb, var(--sj-accent-soft) 64%, transparent), transparent 66%),
        var(--sj-bg);
    color: var(--sj-text);
    text-align: left;
}
.login-panel {
    width: min(100%, 936px);
    display: grid;
    grid-template-columns: 48% minmax(0, 1fr);
    background: var(--sj-surface);
    border-radius: 24px;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--sj-line) 70%, transparent),
        0 4px 14px #34271208, 0 24px 64px -20px #34271233;
    overflow: hidden;
}
.login-panel.form-only {
    width: min(100%, 488px);
    grid-template-columns: minmax(0, 1fr);
}
.access-panel {
    min-width: 0;
    padding: 36px clamp(32px, 5.4vw, 60px) 32px;
}
.login-page .guest-nav { height: auto; }
.login-page :deep(.studio-inner) {
    width: 100%;
    padding: 0;
    gap: 10px;
}
.login-page :deep(.wordmark) {
    padding: 0;
    gap: 9px;
    font-family: inherit;
    font-size: 20px;
    font-weight: 500;
    letter-spacing: -.025em;
}
.login-page :deep(.wordmark img) { width: 30px; height: 30px; }
.login-page :deep(.studio-mark) { filter: brightness(0); }
html.dark .login-page :deep(.studio-mark) { filter: brightness(0) invert(1); }
.login-form { margin-top: 36px; }
h1 {
    margin: 0 0 26px;
    font-size: 35px;
    line-height: 1.25;
    overflow-wrap: anywhere;
    letter-spacing: -.025em;
    font-weight: 500;
    outline: none;
}
.credentials { display: grid; gap: 18px; }
.input-container label {
    display: block;
    margin-bottom: 8px;
    font-size: 16px;
    line-height: 1.4;
}
.input-container :deep(.el-input) {
    --el-input-text-color: var(--sj-text);
    --el-input-placeholder-color: var(--sj-muted);
    --el-input-icon-color: var(--sj-muted);
    --el-input-bg-color: var(--sj-surface);
    --el-input-border-color: var(--sj-line);
    --el-input-hover-border-color: var(--sj-muted);
    --el-input-focus-border-color: var(--sj-focus);
    --el-input-border-radius: 12px;
    font-size: 16px;
}
.input-container :deep(.el-input__wrapper) { min-height: 48px; padding: 0 15px; }
.input-container :deep(.el-input__inner) { font-size: 16px; }
.input-container :deep(.el-input__password:hover) { color: var(--sj-accent); }
.login-form .submit {
    margin: 8px 0 0;
    width: 100%;
    height: 48px;
    font-size: 17px;
    font-weight: 600;
    border: none;
    border-radius: 12px;
    background: var(--sj-text);
    color: var(--sj-bg);
    transition: background-color .16s, color .16s;
}
.login-form .submit:hover:not(:disabled) {
    background: var(--sj-accent);
    color: var(--sj-on-accent);
}
.login-form .submit:disabled { opacity: .7; }
.switch-mode {
    margin: 14px auto 0;
    padding: 0 8px;
    min-height: 44px;
    border: none;
    background: none;
    color: var(--sj-accent);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    font-size: 15px;
}
.switch-mode:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 4px; }
.switch-mode:disabled { cursor: wait; }
@media (max-width: 940px) {
    .login-panel:not(.form-only) { grid-template-columns: minmax(0, 1fr) min(56%, 440px); }
    .access-panel { padding: 30px 36px 26px; }
    .login-form { margin-top: 28px; }
}
@media (max-width: 720px) and (min-height: 476px), (max-width: 580px) {
    .login-page { --edge: clamp(12px, 4vw, 24px); }
    .login-panel, .login-panel:not(.form-only) {
        grid-template-columns: minmax(0, 1fr);
        width: min(100%, 460px);
        border-radius: 20px;
    }
    .login-panel :deep(.horizon) { height: clamp(112px, min(24svh, 100svh - 512px), 222px); }
    .access-panel { padding: 20px clamp(20px, 6vw, 36px) 22px; }
    .login-page :deep(.wordmark) { font-size: 18px; gap: 7px; }
    .login-page :deep(.wordmark img) { width: 27px; height: 27px; }
    .login-form { margin-top: 22px; }
    h1 { margin-bottom: 21px; font-size: 31px; }
    .credentials { gap: 16px; }
    .login-form .submit { margin-top: 4px; }
    .switch-mode { margin-top: 8px; }
}
@media (max-height: 680px) {
    .login-page { --edge: 12px; }
    .access-panel { padding-block: 14px 16px; }
    .login-form { margin-top: 14px; }
    h1 { font-size: 29px; margin-bottom: 16px; }
    .credentials { gap: 13px; }
    .input-container label { margin-bottom: 5px; }
    .input-container :deep(.el-input__wrapper) { min-height: 44px; }
    .login-form .submit { height: 46px; margin-top: 4px; }
    .switch-mode { margin-top: 6px; }
}
@media (max-height: 475px) and (min-width: 581px) {
    .login-page { --edge: 8px; }
    .access-panel { padding: 8px 24px; }
    .login-page :deep(.wordmark) { font-size: 17px; }
    .login-form { margin-top: 6px; }
    h1 { font-size: 25px; margin-bottom: 10px; }
    .credentials { gap: 9px; }
    .switch-mode { margin-top: 2px; }
}
@media (prefers-reduced-motion: reduce) {
    .login-form .submit { transition: none; }
}
</style>

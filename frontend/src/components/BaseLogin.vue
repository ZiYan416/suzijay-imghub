<template>
    <div class="login-page viewport-page">
        <div class="horizon" aria-hidden="true">
            <img src="/lunar/dawn.webp" alt="" width="1440" height="900" fetchpriority="high" />
        </div>
        <StudioNav guest />
        <main class="access-panel">
            <h1 v-if="siteTitle && siteTitle !== 'SuziJay ImgHub'" class="custom-title">{{ siteTitle }}</h1>
            <h1 v-else>SuziJay <span>ImgHub</span></h1>
            <form class="login-form" :aria-label="title" @submit.prevent="handleSubmit">
                <div class="modes" role="group" :aria-label="$t('studio.loginMode')">
                    <button type="button" :aria-pressed="!isAdmin" :disabled="loading" @click="$emit('switch-mode', false)">
                        <el-icon><Upload /></el-icon>{{ $t('studio.upload') }}
                    </button>
                    <button type="button" :aria-pressed="isAdmin" :disabled="loading" @click="$emit('switch-mode', true)">
                        <el-icon><Grid /></el-icon>{{ $t('studio.admin') }}
                    </button>
                </div>
                <div :key="isAdmin" class="credentials">
                    <div v-for="field in fields" :key="field.key" class="input-container">
                        <label :for="field.key">{{ field.label }}</label>
                        <el-input :id="field.key" v-model="formData[field.key]" :name="isAdmin ? field.key : 'authCode'"
                            :placeholder="field.placeholder" :type="field.type || 'text'"
                            :show-password="field.showPassword" :disabled="loading"
                            :autocomplete="field.autocomplete"
                            :enterkeyhint="field.type === 'password' ? 'go' : 'next'" required>
                            <template v-if="field.icon" #prefix>
                                <el-icon><component :is="field.icon" /></el-icon>
                            </template>
                        </el-input>
                    </div>
                    <el-button type="primary" native-type="submit" class="submit" :loading="loading" :disabled="loading">
                        {{ submitText || $t('login.submit') }}
                        <el-icon v-if="!loading"><Right /></el-icon>
                    </el-button>
                </div>
            </form>
        </main>
    </div>
</template>

<script>
import StudioNav from '@/components/StudioNav.vue'

export default {
    name: 'BaseLogin',
    components: { StudioNav },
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
        siteTitle() {
            return this.$store.getters.userConfig?.siteTitle
        },
    },
    watch: {
        isAdmin() {
            this.formData = {}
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
    --sky: #050403;
    --ivory: #f9f1e2;
    --champagne: #edce9c;
    --sj-focus: var(--champagne);
    --el-color-primary: var(--champagne);
    --sun-height: 63%;
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-rows: auto 1fr;
    background: var(--sky);
    color: var(--ivory);
}
html.dark .login-page {
    --champagne: #d7b57d;
    --ivory: #eee6d9;
}
.horizon, .horizon::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
}
.horizon {
    overflow: hidden;
    z-index: -1;
}
/* Keep the sun (37.7%, 59.5% in the still) in view on both wide and portrait screens. */
.horizon img {
    position: absolute;
    top: var(--sun-height);
    left: 37.7%;
    width: max(101%, var(--stable-height) * 1.5);
    max-width: none;
    height: auto;
    transform: translate(-37.7%, -59.5%);
    transform-origin: 37.7% 59.5%;
    mask-image: linear-gradient(transparent, #000 17%);
    animation: lunar-drift 38s ease-in-out infinite alternate;
}
.horizon::after {
    content: "";
    background: linear-gradient(90deg, transparent 40%, rgb(5 4 3 / 65%) 74%, rgb(5 4 3 / 50%)),
                linear-gradient(transparent 66%, rgb(5 4 3 / 34%));
}
html.dark .horizon { opacity: .76; }
.access-panel {
    box-sizing: border-box;
    width: min(82%, 1440px);
    margin: 0 auto;
    padding: max(28px, calc(var(--stable-height) * .43 - 195px)) 0 44px;
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(316px, 28vw, 380px);
    gap: 6vw;
    align-items: start;
    text-align: left;
}
h1 {
    margin: 62px 0 0;
    font-size: min(6vw, 108px);
    font-weight: 400;
    line-height: 1.18;
    letter-spacing: -.028em;
    text-wrap: balance;
}
h1 span { color: var(--champagne); }
.custom-title {
    overflow-wrap: anywhere;
}
.login-form {
    min-width: 0;
    color-scheme: dark;
    animation: arrive .55s ease-out;
}
.modes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    position: relative;
    padding: 4px;
    gap: 4px;
    border-radius: 28px;
    background: rgb(239 225 200 / 9%);
    box-shadow: inset 0 0 0 1px rgb(250 234 210 / 13%);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
}
.modes button {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    border-radius: 24px;
    padding: 0;
    border: 0;
    background: none;
    color: #c3bbaf;
    cursor: pointer;
    font-size: 17px;
    transition: color .2s, background .2s;
}
.modes button[aria-pressed="true"] {
    background: rgb(248 229 197 / 15%);
    box-shadow: inset 0 1px 0 rgb(250 234 210 / 19%), 0 2px 5px #0002;
    color: var(--champagne);
    font-weight: 600;
}
.modes button:hover { color: var(--ivory); }
.modes button:disabled { cursor: wait; }
.credentials {
    margin-top: 32px;
    display: grid;
    gap: 20px;
    animation: arrive .23s ease-out;
}
.input-container label { display: block; margin-bottom: 10px; font-size: 15px; line-height: 1.4; }
.input-container :deep(.el-input) {
    --el-input-text-color: var(--ivory);
    --el-input-placeholder-color: #b7afa2;
    --el-input-icon-color: #c9c1b4;
    --el-text-color-placeholder: #c9c1b4;
    --el-input-bg-color: rgb(29 25 20 / 72%);
    --el-input-border-color: rgb(249 241 226 / 28%);
    --el-input-hover-border-color: rgb(249 241 226 / 55%);
    --el-input-focus-border-color: var(--champagne);
    --el-input-border-radius: 15px;
    font-size: 16px;
}
.input-container :deep(.el-input__wrapper) {
    min-height: 50px;
    padding: 0 16px;
}
.input-container :deep(.el-input__inner) { font-size: 16px; }
.input-container :deep(.el-input__password:hover) { color: var(--champagne); }
.login-form .submit {
    margin: 8px 0 0;
    width: 100%;
    height: 50px;
    font-size: 16px;
    font-weight: 600;
    border-radius: 26px;
    color: #251b0f;
    background: var(--champagne);
    border: none;
    transition: background-color .2s;
}
.login-form .submit:hover:not(:disabled) { background: #f7dfb6; }
.submit :deep(.el-icon) { margin-left: 10px; }
@keyframes lunar-drift {
    to { transform: translate(-37.7%, -59.5%) scale(1.045); }
}
@keyframes arrive {
    from { opacity: 0; transform: translateY(8px); }
}
@media (min-width: 560px) and (max-width: 990px) and (orientation: landscape) {
    .access-panel {
        width: 90%;
        grid-template-columns: minmax(0, 1fr) clamp(252px, 38vw, 316px);
        gap: 5vw;
    }
    h1 { font-size: 5.35vw; margin-top: 52px; }
}
@media (max-width: 900px) and (orientation: portrait), (max-width: 559px) {
    .login-page { --sun-height: max(74%, min(81%, 566px)); }
    .horizon img { left: 50%; width: max(133%, var(--stable-height) * 1.1); }
    .horizon::after {
        background: linear-gradient(rgb(5 4 3 / 12%), rgb(5 4 3 / 55%) 50%, transparent 73%, rgb(5 4 3 / 18%));
    }
    .access-panel {
        width: min(86%, 390px);
        grid-template-columns: minmax(0, 1fr);
        align-content: start;
        padding-top: clamp(12px, calc(var(--stable-height) * .26 - 154px), 118px);
        gap: clamp(18px, 4vh, 42px);
    }
    h1 { margin: 0; text-align: center; font-size: min(11.4vw, 52px); }
    .credentials { margin-top: 22px; gap: 16px; }
    .input-container label { margin-bottom: 8px; }
    .login-form .submit { margin-top: 4px; }
}
@media (max-height: 700px) {
    .access-panel { padding-block: 8px 24px; }
    .credentials { margin-top: 12px; gap: 10px; }
    .input-container label { margin-bottom: 5px; }
    .login-form .submit { margin-top: 4px; height: 44px; }
    .input-container :deep(.el-input__wrapper) { min-height: 44px; }
    .modes { padding: 2px; }
}
@media (max-height: 420px) and (orientation: landscape) {
    .login-page .guest-nav { height: 46px; }
    .access-panel { padding-block: 0 10px; }
}
@media (prefers-reduced-transparency: reduce) {
    .modes { background: #201f1c; backdrop-filter: none; }
}
@media (prefers-reduced-motion: reduce) {
    .horizon img, .login-form, .credentials { animation: none; }
}
</style>

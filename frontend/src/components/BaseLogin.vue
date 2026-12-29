<template>
    <div class="login-page">
        <StudioNav guest />
        <main class="access-panel">
            <figure class="moon-plate">
                <img class="moon" src="/lunar/limb.webp" alt="" fetchpriority="high">
                <div class="reticle" aria-hidden="true"></div>
                <figcaption>
                    <span>SuziJay</span>
                    <span>ImgHub</span>
                </figcaption>
            </figure>
            <section class="login-side" aria-labelledby="login-title">
                <form class="login-form" @submit.prevent="handleSubmit">
                    <h1 id="login-title">{{ title }}</h1>
                    <div v-for="field in fields" :key="field.key" class="input-container">
                        <label :for="field.key">{{ field.label }}</label>
                        <el-input :id="field.key" v-model="formData[field.key]"
                            :placeholder="field.placeholder" :type="field.type || 'text'"
                            :show-password="field.showPassword" :disabled="loading"
                            :autocomplete="field.type === 'password' ? 'current-password' : 'username'"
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
                    <router-link :to="isAdmin ? '/login' : '/adminLogin'" class="switch-login">
                        {{ $t(isAdmin ? 'studio.switchUpload' : 'studio.switchAdmin') }}
                    </router-link>
                </form>
            </section>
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
    emits: ['submit'],
    data() {
        return { formData: Object.fromEntries(this.fields.map(field => [field.key, ''])) }
    },
    methods: {
        handleSubmit() {
            if (!this.loading) this.$emit('submit', { ...this.formData })
        },
    },
}
</script>

<style scoped>
.login-page { min-height: var(--page-height); display: flex; flex-direction: column; background: var(--sj-bg); }
.access-panel {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(420px, 1fr);
    gap: 4%;
    width: min(92%, 1320px);
    min-height: 510px;
    margin: 0 auto;
    padding-block: clamp(26px, 5.5vh, 72px);
    box-sizing: border-box;
}
.moon-plate {
    position: relative;
    margin: 0;
    border-radius: 20px;
    overflow: hidden;
    background: #050607;
    color: #f8f3e7;
}
.moon { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 16% center; }
.moon-plate::after {
    content: "";
    position: absolute;
    inset: 35% 0 0;
    background: linear-gradient(transparent, rgba(4, 5, 6, .75));
}
.reticle {
    position: absolute;
    width: 29%;
    aspect-ratio: 1;
    right: 13%;
    top: 26%;
    border-radius: 50%;
    border: 1px solid #ffe4a857;
}
.reticle::before, .reticle::after { content: ""; position: absolute; background: #ffe4a8; inset: 50% auto auto 50%; transform: translate(-50%, -50%); }
.reticle::before { width: 17px; height: 1px; }
.reticle::after { width: 1px; height: 17px; }
figcaption {
    display: flex; gap: .2em; align-items: baseline; position: absolute; left: 8%; bottom: 8%; z-index: 1;
    font: 400 clamp(42px, 5.25vw, 82px)/1.05 var(--sj-serif); letter-spacing: -.055em;
}
figcaption span:last-child { font-style: italic; color: #dec69b; }
.login-side { display: grid; place-items: center; text-align: left; }
.login-form { width: min(100%, 368px); display: flex; flex-direction: column; gap: 24px; }
h1 { font-size: clamp(26px, 2.3vw, 36px); line-height: 1.4; letter-spacing: -.04em; font-weight: 600; margin: 0 0 12px; }
.input-container label { font-size: 14px; display: block; margin-bottom: 10px; font-weight: 500; }
.input-container :deep(.el-input__wrapper) { border-radius: 10px; padding-inline: 16px; min-height: 48px; }
.input-container :deep(input) { font-size: 16px; }
.submit { height: 50px; font-size: 16px; margin-top: 6px; border: none; border-radius: 10px; }
.submit :deep(.el-icon) { margin-left: 10px; }
.switch-login { color: var(--sj-muted); text-decoration: none; font-size: 14px; margin: 0 auto; padding: 4px 8px; }
.switch-login:hover { color: var(--sj-gold); text-decoration: underline; text-underline-offset: 5px; }
@media (max-width: 900px) {
    .access-panel { grid-template-columns: minmax(0, 1fr); grid-template-rows: clamp(115px, 25vh, 200px) auto; gap: 32px; margin: 0 auto; flex: none; width: min(90%, 520px); min-height: 0; padding-block: 24px 42px; }
    .moon { object-position: 10% 34%; }
    figcaption { font-size: 34px; left: 6%; bottom: 13%; }
    .reticle { width: 18%; top: 15%; }
    .login-form { gap: 18px; width: 100%; }
    h1 { font-size: 25px; margin-bottom: 6px; }
}
</style>

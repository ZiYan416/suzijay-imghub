<template>
    <div class="status-page viewport-page">
        <StudioNav guest />
        <main data-entry="up">
            <div class="status-art" aria-hidden="true">
                <span v-if="kind === 'notFound'">404</span>
                <el-icon v-else-if="kind === 'whitelist'"><Clock /></el-icon>
                <el-icon v-else><Lock /></el-icon>
            </div>
            <h1>{{ heading }}</h1>
            <p>{{ $t(messageKey + '.description') }}</p>
            <div class="actions">
                <router-link class="home" to="/">{{ $t('whitelist.goHome') }}</router-link>
                <button type="button" @click="goBack">{{ $t('whitelist.goBack') }}</button>
            </div>
            <div class="related">
                <router-link v-if="kind === 'notFound'" to="/dashboard">{{ $t('studio.library') }}</router-link>
                <a v-if="kind === 'blocked'" href="https://github.com/MarSeventh/CloudFlare-ImgBed/issues"
                    target="_blank" rel="noopener noreferrer">{{ $t('accessPage.support') }}</a>
                <button type="button" @click="refresh">{{ $t('whitelist.refreshPage') }}</button>
            </div>
        </main>
    </div>
</template>

<script>
import { useHead } from '@vueuse/head'
import { computed } from 'vue'
import i18n from '@/locales'
import backgroundManager from '@/mixins/backgroundManager'
import StudioNav from '@/components/StudioNav.vue'

export default {
    name: 'StatusPage',
    mixins: [backgroundManager],
    components: { StudioNav },
    props: { kind: { type: String, required: true } },
    setup(props) {
        const messageKey = computed(() => props.kind === 'whitelist' ? 'whitelist' : 'accessPage.' + props.kind)
        const heading = computed(() => i18n.global.t(messageKey.value + '.title'))
        useHead({ title: heading, meta: [{ name: 'robots', content: 'noindex,nofollow' }] })
        return { heading, messageKey }
    },
    mounted() {
        this.initializeBackground('uploadBkImg', '.status-page', false, true)
    },
    methods: {
        goBack() {
            if (window.history.length > 1) this.$router.back()
            else this.$router.push('/')
        },
        refresh() { window.location.reload() },
    },
}
</script>

<style scoped>
.status-page {
    --ivory: var(--sj-text);
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    background: var(--sj-bg);
    color: var(--sj-text);
}
.status-page :deep(.studio-mark) { filter: brightness(0); }
html.dark .status-page :deep(.studio-mark) { filter: brightness(0) invert(1); }
main {
    box-sizing: border-box;
    margin: auto;
    padding: 32px 22px 80px;
    max-width: 520px;
    position: relative;
}
.wallpaper-background-active main { background: var(--sj-surface); border-radius: 26px; padding: 38px; }
.status-art {
    background: var(--sj-accent-soft);
    color: var(--sj-accent);
    display: inline-grid;
    place-items: center;
    width: 90px;
    height: 90px;
    border-radius: 27px;
    font-size: 39px;
}
.status-art span { font-size: 33px; font-weight: 650; letter-spacing: -1.5px; }
h1 { margin: 28px 0 14px; font: var(--sj-heading); }
p { margin: 0; color: var(--sj-muted); line-height: 1.7; text-wrap: pretty; }
.actions, .related { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; }
.actions { margin-top: 30px; }
button, a {
    font: inherit; text-decoration: none; cursor: pointer; border: 0;
    display: inline-grid; place-items: center; min-height: 44px;
    border-radius: 24px; padding: 0 24px; background: var(--sj-inset); color: var(--sj-text);
}
.home { background: var(--sj-accent); color: var(--sj-on-accent); }
.related { margin-top: 12px; }
.related > * { font-size: 14px; background: transparent; padding-inline: 10px; color: var(--sj-accent); }
.related > :hover { text-decoration: underline; }
</style>

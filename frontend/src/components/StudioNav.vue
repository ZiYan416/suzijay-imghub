<template>
    <header class="studio-nav" :class="{ 'guest-nav': guest }">
        <div class="studio-inner">
            <router-link class="wordmark" to="/" :aria-label="userConfig?.siteTitle || 'SuziJay ImgHub'">
                <img v-if="userConfig?.logoUrl" alt="" :src="userConfig.logoUrl" />
                <img v-else class="studio-mark" :src="guest && !showTitle ? '/lunar/imghub.svg#ivory' : '/lunar/imghub.svg'" alt="" />
                <span v-if="!guest || showTitle">{{ userConfig?.siteTitle || 'SuziJay ImgHub' }}</span>
            </router-link>
            <nav v-if="!guest" id="studio-links" :aria-label="$t('studio.nav')">
                <router-link v-for="item in links" :key="item.key" :to="item.to"
                    :class="{ current: item.key === active }"
                    :aria-current="item.key === active ? 'page' : undefined"
                    :aria-label="$t('studio.' + item.key)" :title="$t('studio.' + item.key)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="item.icon"/></svg>
                    <span>{{ $t('studio.' + item.key) }}</span>
                </router-link>
            </nav>
            <div class="studio-actions">
                <button class="nav-control locale" type="button" :title="$t('language.switchTo')" :aria-label="$t('language.switchTo')"
                    @click="setLocale($i18n.locale === 'zh-CN' ? 'en' : 'zh-CN')">
                    {{ $i18n.locale === 'zh-CN' ? 'EN' : '中文' }}
                </button>
                <ToggleDark />
                <el-dropdown v-if="!guest" trigger="click" placement="bottom-end" @command="accountAction">
                    <button class="nav-control account" :class="{ current: active === 'users' }" type="button" :title="$t('studio.account')" :aria-label="$t('studio.account')">
                        <el-icon><User/></el-icon>
                    </button>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item command="users" :icon="User">{{ $t('dashboardTabs.userManagement') }}</el-dropdown-item>
                            <el-dropdown-item command="logout" :icon="SwitchButton" divided>{{ $t('dashboard.logout') }}</el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
            </div>
        </div>
    </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { SwitchButton, User } from '@element-plus/icons-vue'
import ToggleDark from '@/components/ToggleDark.vue'
import i18n, { setLocale } from '@/locales'
import axios from '@/utils/axios'
import { requestErrorCode, requestErrorMessage } from '@/utils/requestError'
import { toast } from '@/utils/toast'

const props = defineProps({ active: String, guest: Boolean, showTitle: Boolean })
const links = [
    { key: 'upload', to: '/', icon: 'M12 15V3m-5 5 5-5 5 5M4 13v5a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-5' },
    { key: 'library', to: '/dashboard', icon: 'M6 4h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V7q0-3 3-3Zm-3 12 4-4q1-1 2 0l4 4 3-3q1-1 2 0l3 3M16 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z' },
    { key: 'overview', to: '/systemConfig#status', icon: 'M4 12h2q1 0 1 1v6q0 1-1 1H4q-1 0-1-1v-6q0-1 1-1Zm7-8h2q1 0 1 1v14q0 1-1 1h-2q-1 0-1-1V5q0-1 1-1Zm7 4h2q1 0 1 1v10q0 1-1 1h-2q-1 0-1-1V9q0-1 1-1Z' },
    { key: 'settings', to: '/systemConfig#upload', icon: 'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z' },
]
const router = useRouter()
const store = useStore()
const userConfig = computed(() => store.getters.userConfig)
async function accountAction(command) {
    if (command === 'users') return router.push('/customerConfig')
    // A signed-in administrator can use the upload workspace, so sign out both sessions.
    const t = i18n.global.t
    try {
        const response = await axios.post('/api/auth/logout', {})
        if (requestErrorCode(response) || response.data !== 'Logged out') {
            toast.error(t('login.logoutFailed'))
            return
        }
    } catch (error) {
        toast.error(requestErrorMessage(error, t('login.logoutFailed')))
        return
    }
    store.commit('setUserLoggedIn', false)
    store.commit('setAdminLoggedIn', false)
    await router.push(props.active === 'upload' ? '/login' : '/adminLogin')
    toast.success(t('upload.logoutSuccess'))
}
</script>

<style scoped>
.studio-nav {
    position: fixed;
    z-index: 1460;
    inset: 0 auto 0 0;
    box-sizing: border-box;
    width: var(--sj-side);
    text-align: left;
    color: var(--sj-text);
    background: var(--sj-surface);
    border-right: 1px solid var(--sj-line);
}
.studio-inner {
    height: 100%;
    box-sizing: border-box;
    padding: max(30px, env(safe-area-inset-top)) 14px max(22px, env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 36px;
    overflow: auto;
}
.studio-nav a { text-decoration: none; color: inherit; }
.wordmark {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    padding: 0 6px;
    font: 600 17px/1.2 var(--sj-serif);
    letter-spacing: -.65px;
}
.wordmark span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wordmark img { width: 33px; height: 33px; flex: none; object-fit: contain; }
.studio-nav:not(.guest-nav) .studio-mark { filter: brightness(0); }
html.dark .studio-nav:not(.guest-nav) .studio-mark { filter: brightness(0) invert(1); }
nav { display: grid; gap: 5px; }
nav a {
    display: flex;
    align-items: center;
    gap: 13px;
    box-sizing: border-box;
    padding: 0 15px;
    min-height: 44px;
    border-radius: 11px;
    font-size: 15px;
    font-weight: 500;
    transition: background-color .16s, color .16s;
}
nav a svg { width: 20px; height: 20px; flex: none; color: var(--sj-muted); }
nav a:hover, .nav-control:hover { background: color-mix(in srgb, currentColor 6%, transparent); }
nav a.current {
    color: var(--sj-accent);
    background: var(--sj-accent-soft);
    font-weight: 600;
}
nav a.current svg { color: inherit; }
.studio-actions {
    display: flex;
    align-items: center;
    justify-content: space-evenly;
    gap: 4px;
    margin-top: auto;
    padding-top: 15px;
    border-top: 1px solid var(--sj-line);
    flex: none;
}
.nav-control {
    display: inline-grid;
    place-items: center;
    color: var(--sj-text);
    padding: 0;
    width: 40px;
    height: 40px;
    background: transparent;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    font-size: 19px;
}
.nav-control.locale { font-size: 13px; font-weight: 600; }
.account { color: var(--sj-gold); background: var(--sj-accent-soft); }
.account.current { box-shadow: inset 0 0 0 1px var(--sj-gold); }
@media (min-width: 851px) and (max-width: 1119px) {
    .studio-nav:not(.guest-nav) .studio-inner { padding-inline: 12px; }
    .studio-nav:not(.guest-nav) .wordmark span, nav a span { display: none; }
    .wordmark, nav a { justify-content: center; padding: 0; }
    .studio-actions { flex-direction: column; }
}
.guest-nav {
    --theme-trigger-color: var(--ivory);
    position: relative;
    width: 100%;
    height: 80px;
    border: none;
    background: none;
}
.guest-nav .studio-inner {
    padding: 0;
    width: min(92%, 1440px);
    margin: auto;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    overflow: visible;
}
.guest-nav .studio-actions { margin: 0; border: 0; padding: 0; flex-direction: row; }
.guest-nav .nav-control { color: var(--ivory); }
.guest-nav .studio-mark { width: 40px; height: 40px; }
@media (max-width: 850px) {
    .studio-nav {
        position: relative;
        inset: auto;
        width: 100%;
        height: auto;
        border: none;
        background: none;
    }
    .studio-nav .studio-inner {
        width: 100%;
        box-sizing: border-box;
        padding: max(10px, env(safe-area-inset-top)) var(--sj-gutter) 4px;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        overflow: visible;
        gap: 6px;
    }
    .wordmark { max-width: calc(100% - 128px); gap: 7px; padding: 0; }
    .wordmark img, .guest-nav .studio-mark { width: 30px; height: 30px; }
    .studio-actions { margin: 0; padding: 0; border: none; gap: 0; }
    .nav-control { width: 42px; height: 44px; }
    .nav-control.account { background: transparent; }
    .guest-nav .wordmark { max-width: none; }
    @media (max-width: 360px) {
        .wordmark { font-size: 14px; gap: 5px; }
        .wordmark img { width: 27px; height: 27px; }
    }
    nav {
        position: fixed;
        z-index: 1;
        bottom: calc(env(safe-area-inset-bottom) + 10px);
        left: 50%;
        transform: translateX(-50%);
        width: min(410px, 100% - 30px);
        box-sizing: border-box;
        padding: 5px;
        display: grid;
        grid-template-columns: repeat(4,1fr);
        gap: 2px;
        border-radius: 31px;
        border: 1px solid color-mix(in srgb, var(--sj-surface) 66%, transparent);
        background: var(--sj-glass);
        box-shadow: 0 2px 6px #25241c0d, 0 8px 28px #29241324, 0 0 0 1px #70695820;
        -webkit-backdrop-filter: blur(24px) saturate(1.5);
        backdrop-filter: blur(24px) saturate(1.5);
    }
    nav a {
        box-sizing: border-box;
        min-width: 0;
        height: auto;
        flex-direction: column;
        justify-content: center;
        padding: 4px 0;
        gap: 3px;
        min-height: 50px;
        font-size: 11px;
        line-height: 1.25;
        border-radius: 26px;
        color: var(--sj-muted);
    }
    nav a svg { width: 20px; height: 20px; color: inherit; }
    @media (max-height: 500px) {
        nav a { min-height: 42px; flex-direction: row; gap: 6px; }
    }
}
</style>

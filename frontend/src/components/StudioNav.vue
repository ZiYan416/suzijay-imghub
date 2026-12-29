<template>
    <header class="studio-nav" :class="{ 'guest-nav': guest }" @keydown.esc="closeMenu">
        <div class="studio-inner">
            <router-link class="wordmark" to="/" :aria-label="guest ? userConfig?.siteTitle || 'SuziJay ImgHub' : undefined" @click="mobileOpen = false">
                <img v-if="userConfig?.logoUrl" alt="" :src="userConfig.logoUrl" />
                <img v-else class="studio-mark" src="/lunar/suzi-jay.svg" alt="" />
                <span v-if="!guest">{{ userConfig?.siteTitle || 'SuziJay ImgHub' }}</span>
            </router-link>
            <nav v-if="!guest" id="studio-links" :class="{ expanded: mobileOpen }" :aria-label="$t('studio.nav')">
                <router-link v-for="item in links" :key="item.key" :to="item.to"
                    :class="{ current: item.key === active }"
                    :aria-current="item.key === active ? 'page' : undefined"
                    @click="mobileOpen = false">
                    {{ $t('studio.' + item.key) }}
                </router-link>
            </nav>
            <div class="studio-actions">
                <button class="nav-control locale" type="button" :title="$t('language.switchTo')" :aria-label="$t('language.switchTo')"
                    @click="setLocale($i18n.locale === 'zh-CN' ? 'en' : 'zh-CN')">
                    {{ $i18n.locale === 'zh-CN' ? 'EN' : '中文' }}
                </button>
                <el-dropdown trigger="click" placement="bottom-end" @command="selectTheme" @visible-change="mobileOpen = false">
                    <button type="button" class="nav-control" :aria-label="$t('studio.theme')" :title="$t('studio.theme')">
                        <el-icon><Moon v-if="useDarkMode"/><Sunny v-else/></el-icon>
                    </button>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item v-for="name in ['light', 'dark', 'auto']" :key="name" :command="name">
                                <span class="theme-label">{{ $t('studio.' + name) }}</span>
                                <el-icon v-if="name === theme"><Check/></el-icon>
                            </el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
                <el-dropdown v-if="!guest" trigger="click" placement="bottom-end" @command="accountAction" @visible-change="mobileOpen = false">
                    <button class="nav-control account" type="button" :title="$t('studio.account')" :aria-label="$t('studio.account')">
                        <el-icon><User/></el-icon>
                    </button>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item command="users" :icon="User">{{ $t('dashboardTabs.userManagement') }}</el-dropdown-item>
                            <el-dropdown-item command="logout" :icon="SwitchButton" divided>{{ $t('dashboard.logout') }}</el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
                <button v-if="!guest" ref="menu" class="nav-control mobile-toggle" type="button"
                    aria-controls="studio-links" :aria-expanded="mobileOpen" :aria-label="$t('studio.nav')" @click="mobileOpen = !mobileOpen">
                    <el-icon><Close v-if="mobileOpen"/><Expand v-else/></el-icon>
                </button>
            </div>
        </div>
        <div v-if="mobileOpen" class="menu-backdrop" @click="closeMenu"></div>
    </header>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { Check, Close, Expand, Moon, Sunny, SwitchButton, User } from '@element-plus/icons-vue'
import i18n, { setLocale } from '@/locales'
import axios from '@/utils/axios'
import { requestErrorCode, requestErrorMessage } from '@/utils/requestError'
import { toast } from '@/utils/toast'

const props = defineProps({ active: String, guest: Boolean })
const links = [
    { key: 'upload', to: '/' },
    { key: 'library', to: '/dashboard' },
    { key: 'overview', to: '/systemConfig#status' },
    { key: 'settings', to: '/systemConfig#upload' },
]
const router = useRouter()
const store = useStore()
const userConfig = computed(() => store.getters.userConfig)
const useDarkMode = computed(() => store.getters.useDarkMode)
const theme = computed(() => !store.getters.cusDarkMode ? 'auto' : useDarkMode.value ? 'dark' : 'light')
const mobileOpen = ref(false)
const menu = ref(null)
function closeMenu() {
    if (mobileOpen.value) {
        mobileOpen.value = false
        menu.value.focus()
    }
}
function selectTheme(mode) {
    store.commit('setCusDarkMode', mode !== 'auto')
    if (mode !== 'auto') store.commit('setUseDarkMode', mode === 'dark')
}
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
    position: relative;
    z-index: 110;
    width: 100%;
    background: var(--sj-surface);
    border-bottom: 1px solid var(--sj-line);
    color: var(--sj-text);
    height: 72px;
    box-sizing: border-box;
    text-align: left;
}
.guest-nav {
    --sj-surface: transparent;
    --sj-text: var(--ivory);
    --sj-line: transparent;
    --sj-inset: rgb(255 248 236 / 10%);
}
.guest-nav .studio-mark { filter: brightness(0) invert(1); }
.guest-nav .studio-actions { gap: 10px; }
.guest-nav .locale { font-size: 13px; font-weight: 500; }
.studio-inner {
    max-width: 1320px;
    width: 92%;
    height: 100%;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}
.studio-nav a { text-decoration: none; color: inherit; }
.wordmark { display: flex; align-items: center; gap: 10px; min-width: 0; font: 600 21px/1.2 var(--sj-serif); letter-spacing: -.8px; }
.wordmark span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.studio-mark, .wordmark img { width: 34px; height: 34px; flex-shrink: 0; object-fit: contain; }
.studio-mark { filter: brightness(0); }
html.dark .studio-mark { filter: brightness(0) invert(1); }
nav, .studio-actions { display: flex; align-items: center; }
nav { height: 100%; gap: clamp(22px, 3.2vw, 50px); }
nav a { display: flex; align-items: center; position: relative; height: 100%; font-size: 14px; font-weight: 500; }
nav a:not(.current) { color: var(--sj-muted); }
nav a.current, nav a:hover { color: var(--sj-gold); }
nav a.current::after { content: ""; position: absolute; bottom: -1px; inset-inline: 0; height: 2px; background: var(--sj-gold); }
.studio-actions { flex-shrink: 0; gap: 6px; }
.nav-control {
    width: 36px; height: 36px; background: transparent; color: var(--sj-text);
    display: inline-grid; place-items: center; border: 0; border-radius: 50%;
    padding: 0; cursor: pointer; font-size: 19px; transition: background .18s;
}
.nav-control.locale { font-size: 12px; font-weight: 600; }
.nav-control.account { margin-left: 7px; color: var(--sj-gold); background: var(--sj-accent-soft); font-size: 17px; }
.nav-control:hover { background: var(--sj-inset); }
.theme-label { min-width: 74px; margin-right: 14px; }
.mobile-toggle, .menu-backdrop { display: none; }
@media (max-width: 768px) {
    .studio-nav { height: 60px; }
    .studio-inner { width: calc(100% - 32px); gap: 6px; }
    .wordmark { font-size: 18px; gap: 6px; }
    .wordmark img, .studio-mark { width: 27px; height: 27px; }
    .studio-actions { gap: 1px; }
    .nav-control { width: 33px; height: 34px; }
    .nav-control.account { margin: 0 3px; width: 31px; height: 31px; }
    .mobile-toggle { display: inline-grid; }
    nav { display: none; }
    nav.expanded {
        display: grid; grid-template-columns: repeat(2, 1fr); position: absolute; inset: 100% 0 auto; padding: 12px 16px;
        gap: 4px; background: var(--sj-surface); height: auto; border-block: 1px solid var(--sj-line);
    }
    nav a { justify-content: center; height: 44px; border-radius: 8px; }
    nav a.current { background: var(--sj-accent-soft); }
    nav a.current::after { display: none; }
    .menu-backdrop { display: block; position: absolute; inset: calc(100% + 118px) 0 auto; height: calc(100dvh - 178px); background: #0003; }
}
</style>

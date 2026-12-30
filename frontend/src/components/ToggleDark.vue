<template>
    <el-dropdown trigger="click" placement="bottom-end" @command="selectTheme">
        <button type="button" class="theme-trigger" :aria-label="$t('studio.theme')" :title="$t('studio.theme')">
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
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { Check, Moon, Sunny } from '@element-plus/icons-vue'

const store = useStore()
const useDarkMode = computed(() => store.getters.useDarkMode)
const theme = computed(() => !store.getters.cusDarkMode ? 'auto' : useDarkMode.value ? 'dark' : 'light')
function selectTheme(mode) {
    store.commit('setCusDarkMode', mode !== 'auto')
    if (mode !== 'auto') store.commit('setUseDarkMode', mode === 'dark')
}
</script>

<style scoped>
.theme-trigger {
    display: inline-grid;
    place-items: center;
    color: var(--theme-trigger-color, var(--sj-text));
    padding: 0;
    width: 40px;
    height: 40px;
    background: transparent;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    font-size: 20px;
}
.theme-trigger:hover { background: color-mix(in srgb, currentColor 6%, transparent); }
.theme-label { min-width: 74px; margin-right: 14px; }
@media (max-width: 850px) {
    .theme-trigger { width: 42px; height: 44px; }
}
</style>

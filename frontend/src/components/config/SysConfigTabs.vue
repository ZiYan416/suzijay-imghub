<template>
    <nav class="settings-tabs" :class="{ collapsed: isCollapse }" data-entry="down"
        :aria-label="$t('sysConfigTabs.navigation')">
        <div class="tab-list" :class="{ sliding: preview !== null }" :style="{ '--active-tab': preview ?? activeTab }"
            @touchmove.passive="previewTab" @touchend="finishSlide" @touchcancel="preview = null">
            <button v-for="(tab, index) in settingsTabs" :key="tab.id" type="button"
                :class="{ selected: index === (preview ?? activeTab) }"
                :aria-current="activeIndex === tab.id ? 'page' : undefined"
                :aria-label="$t(tab.title)" :title="$t(tab.title)"
                @click="$emit('select', tab.id)">
                <SettingsTabIcon :tab="tab.id" />
                <span class="full-label">{{ $t(tab.title) }}</span>
                <span class="short-label">{{ $t('sysConfigTabs.short.' + tab.id) }}</span>
            </button>
        </div>
        <button type="button" class="toggle" :aria-expanded="!isCollapse" :aria-label="$t('sysConfigTabs.toggle')"
            @click="$emit('update:isCollapse', !isCollapse)">
            <font-awesome-icon :icon="isCollapse ? 'angle-double-right' : 'angle-double-left'" />
        </button>
    </nav>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import SettingsTabIcon from '@/components/icons/SettingsTabIcon.vue';
import { settingsTabs as allTabs } from './settingsOptions';

// 概览已有独立的导航入口。
const settingsTabs = allTabs.filter(tab => tab.id !== 'status');

const props = defineProps({ activeIndex: String, isCollapse: Boolean });
const emit = defineEmits(['select', 'update:isCollapse']);
const compact = useMediaQuery('(max-width: 850px)');
const activeTab = computed(() => settingsTabs.findIndex(tab => tab.id === props.activeIndex));

// 横向滑动只预览选中位置，松手后才触发路由跳转和未保存检查。
const preview = ref(null);
function previewTab(event) {
    const list = event.currentTarget;
    if (event.touches.length !== 1 || !compact.value) return;
    const { clientX, clientY } = event.touches[0];
    const bounds = list.getBoundingClientRect();
    const index = Math.floor((clientX - bounds.left) / bounds.width * settingsTabs.length);
    preview.value = clientY >= bounds.top && clientY <= bounds.bottom && settingsTabs[index] ? index : null;
}

function finishSlide(event) {
    if (preview.value === null) return;
    event.preventDefault();
    const tab = settingsTabs[preview.value];
    preview.value = null;
    emit('select', tab.id);
}

</script>

<style scoped>
.settings-tabs {
    position: relative;
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: var(--admin-width);
    margin: 0 auto 22px;
    padding-bottom: 15px;
    border-bottom: 1px solid var(--sj-line);
    --selected-bg: var(--sj-accent-soft);
}
.tab-list { display: flex; align-items: stretch; gap: 4px; }
button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 40px;
    padding-inline: clamp(9px, 1.1vw, 19px);
    color: var(--sj-muted);
    background: transparent;
    border: none;
    border-radius: 20px;
    font: 500 14px/1 var(--sj-font);
    cursor: pointer;
    transition: color .2s, background .2s;
}
button svg { width: 17px; height: 17px; flex: none; }
.toggle { padding-inline: 13px; }
.toggle svg { width: 13px; }
.short-label, .collapsed .full-label { display: none; }
@media (hover: hover) {
    button:hover { background: var(--sj-inset); color: var(--sj-text); }
}
button[aria-current] {
    color: var(--settings-accent);
    background: var(--selected-bg);
    font-weight: 600;
}
@media (max-width: 850px) {
    .settings-tabs { margin-bottom: 16px; padding-bottom: 12px; }
    .toggle, .full-label { display: none; }
    .short-label { display: block; }
    .tab-list {
        position: relative;
        display: grid;
        width: 100%;
        height: 50px;
        gap: 0;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        touch-action: pan-y;
    }

    .tab-list::before {
        content: "";
        position: absolute;
        inset: 0;
        width: calc(100% / v-bind('settingsTabs.length'));
        transform: translateX(calc(100% * var(--active-tab)));
        background: var(--selected-bg);
        border-radius: 12px;
        pointer-events: none;
    }

    .tab-list button {
        position: relative;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
        height: auto;
        padding: 0;
        gap: 2px;
        color: var(--el-text-color-regular);
        background: transparent;
        font: 500 11px/1.1 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        border-radius: 12px;
        user-select: none;
        transition: none;
    }

    .tab-list button svg { width: 20px; height: 20px; }
    .tab-list button.selected { color: var(--settings-accent); font-weight: 600; }
    .tab-list button:lang(en) { font-size: clamp(10px, 2.8vw, 11px); }
    .tab-list button:focus-visible { outline: 2px solid var(--settings-accent); outline-offset: -2px; }

    @media (prefers-reduced-motion: no-preference) {
        .tab-list::before { transition: transform .25s cubic-bezier(.2, .8, .3, 1); }
        .tab-list.sliding::before { transition-duration: .1s; }
        .tab-list button { transition: color .16s ease; }
        .tab-list button svg { transition: transform .16s ease; }
        .tab-list button:active svg { transform: scale(.91); }
    }
}
</style>

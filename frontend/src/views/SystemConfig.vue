<template>
    <div class="container studio-admin" :class="{ collapsed: isSidebarCollapse, overview: activeIndex === 'status' }"
        :style="{ '--tab-label-width': labelWidth + 'px' }">
        <AdminHeader :active-tab="activeIndex === 'status' ? 'overview' : 'systemConfig'">
            <template #search>
                <SettingsSearch @select="locate" />
            </template>
        </AdminHeader>
        <div class="settings-workspace">
            <SysConfigTabs v-if="activeIndex !== 'status'" :active-index="activeIndex" v-model:isCollapse="isSidebarCollapse"
                @label-width="labelWidth = $event" @select="selectTab" />
            <main class="settings-panel" :class="{ initializing: !controlsReady }"
                :aria-busy="loading" :aria-label="loading ? $t('common.loading') : undefined"
                @animationend="clearHighlight">
                <div v-if="panel?.loadError" class="load-error" data-entry="up" role="alert">
                    <span>{{ panel.loadError }}</span>
                    <el-button plain @click="retryKey++">{{ $t('common.retry') }}</el-button>
                </div>
                <component :is="currentComponent" :key="retryKey" ref="panel" class="settings-content"
                    :inert="loading" :hidden="!!panel?.loadError" data-entry-children="up" />
            </main>
        </div>
    </div>
</template>
<script>
import { useTemplateRef } from 'vue';
import AdminHeader from '@/components/dashboard/AdminHeader.vue';
import SettingsSearch from '@/components/config/SettingsSearch.vue';
import SysConfigTabs from '@/components/config/SysConfigTabs.vue';
import SysCogStatus from '@/components/config/SysCogStatus.vue';
import SysCogUpload from '@/components/config/SysCogUpload.vue';
import SysCogSecurity from '@/components/config/SysCogSecurity.vue';
import SysCogPage from '@/components/config/SysCogPage.vue';
import SysCogOthers from '@/components/config/SysCogOthers.vue';
import SysCogAI from '@/components/config/SysCogAI.vue';

const panels = {
    status: SysCogStatus,
    upload: SysCogUpload,
    security: SysCogSecurity,
    page: SysCogPage,
    ai: SysCogAI,
    others: SysCogOthers
};

export default {
    name: 'SystemConfig',
    components: { AdminHeader, SysConfigTabs, SettingsSearch },
    setup() {
        return { panel: useTemplateRef('panel') };
    },
    data() {
        return { isSidebarCollapse: false, labelWidth: 56, retryKey: 0, controlsReady: false };
    },
    computed: {
        loading() { return !this.panel || this.panel.loading; },
        activeIndex() {
            const id = this.$route.hash.slice(1);
            return Object.hasOwn(panels, id) ? id : 'status';
        },
        currentComponent() { return panels[this.activeIndex]; }
    },
    mounted() {
        if (!this.$route.hash) this.$router.replace({ hash: '#status' });
    },
    watch: {
        loading(loading, previous, onCleanup) {
            this.controlsReady = false;
            if (loading) return;

            // 等浏览器画出已保存的状态，再恢复用户操作时的过渡。
            let frame = requestAnimationFrame(() => {
                frame = requestAnimationFrame(() => { this.controlsReady = true; });
            });
            onCleanup(() => cancelAnimationFrame(frame));
        },
        activeIndex() { this.stopLocating?.(); }
    },
    beforeRouteUpdate(to, from) {
        if (to.hash !== from.hash) return this.canLeave();
    },
    beforeRouteLeave(to) {
        if (to.name !== 'adminLogin' && to.name !== 'login') return this.canLeave();
    },
    methods: {
        selectTab(id) {
            if (id !== this.activeIndex) return this.$router.push({ hash: '#' + id });
        },
        async canLeave() {
            const panel = this.panel;
            if (panel.saving) {
                this.$message.info(this.$t('floatingSave.saving'));
                return false;
            }
            if (!panel.hasUnsavedChanges) return true;
            return this.$confirm(this.$t('settingsSearch.discardPrompt'), this.$t('floatingSave.unsaved'), {
                confirmButtonText: this.$t('settingsSearch.discard'),
                cancelButtonText: this.$t('settingsSearch.stay'),
                type: 'warning',
                // 浏览器后退会先改变 hash，确认框需要等用户选择后再关闭。
                closeOnHashChange: false,
                autofocus: false
            }).then(() => true, () => false);
        },
        async locate(item) {
            const failure = await this.selectTab(item.tab);
            if (failure) return;
            await this.$nextTick();
            // 只在当前页加载成功后定位。切换页面或重新搜索会取消上一次定位。
            this.stopLocating?.();
            const ready = () => !this.loading && !this.panel.loadError;
            const reveal = () => this.reveal(this.panel, item);
            if (ready()) reveal();
            else this.stopLocating = this.$watch(ready, reveal, { flush: 'post', once: true });
        },
        clearHighlight(event) {
            if (event.animationName === 'setting-fill' || event.animationName === 'setting-outline') {
                event.target.classList.remove('search-highlight');
                event.target.style.removeProperty('scroll-margin-top');
            }
        },
        async reveal(panel, item) {
            const find = id => panel.$el.querySelector('[data-setting="' + id + '"]');
            // 上传渠道可能被筛选隐藏，AI 子项可能还没有启用。
            let target = item;
            while (!find(target.id) && target.parent) {
                target = target.parent;
            }
            await panel.revealSetting?.(target);
            await this.$nextTick();
            const element = find(target.id);
            if (!element?.isConnected) return;
            if (target !== item) {
                const key = element.querySelector('.el-switch') ? 'enableFirst' : 'unavailable';
                this.$message.info(this.$t('settingsSearch.' + key, { name: target.title }));
            }
            const previous = panel.$el.querySelector('.search-highlight');
            previous?.classList.remove('search-highlight');
            previous?.style.removeProperty('scroll-margin-top');
            const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
            // 以顶栏和底栏之间的可见区域为准，超出一屏的模块从标题开始显示。
            const header = this.$el.querySelector('.admin-header-content');
            const top = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
            const bottom = parseFloat(getComputedStyle(element).scrollMarginBottom);
            element.style.scrollMarginTop = top + 'px';
            const fits = element.offsetHeight <= window.innerHeight - top - bottom;
            element.scrollIntoView({ block: fits ? 'center' : 'start', behavior: reduced ? 'instant' : 'smooth' });
            element.classList.add('search-highlight');
        }
    }
};
</script>

<style src="@/components/config/settingsForm.css"></style>
<style scoped>
.container {
    /* 两侧各 8px 留白，图标占 40px，文字后留 12px。 */
    --sidebar-width: min(200px, var(--tab-label-width) + 68px);
    background: var(--admin-container-bg-color);
    min-height: var(--page-height);
    color: var(--admin-container-color);
}

.container.collapsed { --sidebar-width: 56px; }

.settings-workspace {
    display: flex;
    align-items: flex-start;
    gap: clamp(20px, 2.2vw, 32px);
    width: var(--admin-width);
    margin: 0 auto;
}
.settings-panel {
    flex: 1;
    min-width: 0;
    padding: 0 0 104px;
}
.settings-panel :deep(.first-title) {
    font-size: 20px;
    font-weight: 550;
    color: var(--sj-text);
}
.settings-panel :deep(.first-title::before) {
    border-width: 0 0 1px;
    border-color: var(--sj-line);
}
.settings-panel :deep(.first-settings > .el-form) {
    border-radius: var(--sj-radius);
    border-color: var(--sj-line);
    box-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
}

.load-error {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 20px 24px;
    border: 1px solid var(--glass-border);
    border-radius: 16px;
    background: var(--glass-bg);
    backdrop-filter: blur(20px) saturate(1.4);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    box-shadow: var(--glass-shadow);
    font-size: 14px;
    color: var(--el-text-color-regular);
}

@media (max-width: 768px), (pointer: coarse) and (max-height: 500px) {
    .container {
        --tab-height: 52px;
        --tab-inset: calc(8px + env(safe-area-inset-bottom));
        --tab-space: calc(var(--tab-height) + var(--tab-inset));
    }

    .settings-panel {
        padding-bottom: calc(var(--tab-space) + 68px);
    }

    .overview .settings-panel { padding-bottom: 28px; }

    .settings-panel :deep([data-setting]) {
        scroll-margin-bottom: var(--tab-space);
    }

    .settings-panel :deep(.floating-save-btn) {
        bottom: calc(var(--tab-space) + 12px);
    }
}
</style>

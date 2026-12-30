<template>
    <StudioNav :active="section" />
    <div class="admin-header-content">
        <header class="admin-heading" data-entry="down">
            <h1>{{ pageTitle }}</h1>
            <div class="admin-header-tools">
                <slot name="search" />
                <button v-if="showLinkFormat" class="link-format" type="button" :title="$t('dashboard.linkFormat')"
                    :aria-label="$t('dashboard.linkFormat')" @click="$emit('link-format')">
                    <font-awesome-icon icon="link" />
                    <span>{{ $t('dashboard.linkFormat') }}</span>
                </button>
            </div>
        </header>
        <slot name="sections" />
    </div>
</template>

<script>
import StudioNav from '@/components/StudioNav.vue';

const sections = {
    dashboard: 'library',
    systemConfig: 'settings',
    customerConfig: 'users',
    overview: 'overview'
};

export default {
    name: 'AdminHeader',
    components: { StudioNav },
    props: {
        activeTab: { type: String, required: true },
        showLinkFormat: Boolean
    },
    emits: ['link-format'],
    computed: {
        section() { return sections[this.activeTab]; },
        pageTitle() {
            return this.section === 'users'
                ? this.$t('dashboardTabs.userManagement')
                : this.$t('studio.' + this.section);
        }
    }
};
</script>

<style src="@/styles/admin-studio.css"></style>
<style scoped>
.admin-header-content {
    position: sticky;
    top: 0;
    z-index: 1500;
    flex: none;
    background: color-mix(in srgb, var(--sj-bg) 87%, transparent);
    backdrop-filter: blur(22px) saturate(1.35);
    -webkit-backdrop-filter: blur(22px) saturate(1.35);
}
.admin-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: var(--admin-width);
    margin: 0 auto;
    padding: 32px 0 22px;
}
.admin-heading h1 {
    margin: 0;
    color: var(--sj-text);
    font: var(--sj-heading);
    text-align: left;
    letter-spacing: .02em;
}
.admin-header-tools {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 8px;
}
.admin-header-tools :deep(.filter-trigger),
.link-format {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    flex: none;
    width: 40px;
    height: 40px;
    border: 1px solid var(--sj-line);
    border-radius: 10px;
    color: var(--sj-muted);
    background: var(--sj-surface);
    font-size: 15px;
    cursor: pointer;
}
.link-format {
    gap: 8px;
    width: auto;
    padding: 0 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
}
.admin-header-tools :deep(.filter-trigger:hover),
.link-format:hover {
    border-color: var(--sj-gold);
    color: var(--sj-gold);
}
.admin-header-tools :deep(.header-icon) {
    width: 1em;
    height: 1em;
    font-size: inherit;
}
.admin-header-tools :deep(.filter-badge) { display: inline-flex; }
@media (max-width: 850px) {
    .admin-heading { padding: 18px 0; }
}
@media (prefers-reduced-transparency: reduce) {
    .admin-header-content { background: var(--sj-bg); backdrop-filter: none; }
}
@media (max-width: 768px) {
    .admin-heading { flex-wrap: wrap; padding: 20px 0 16px; gap: 14px; }
    .admin-header-tools:has(.search-card) { width: 100%; }
    .link-format { width: 40px; padding: 0; }
    .link-format span { display: none; }
}
@media (max-height: 560px), (max-width: 520px) {
    .admin-header-content { position: relative; }
}
</style>

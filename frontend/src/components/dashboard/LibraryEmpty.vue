<template>
    <section class="empty-library" role="status">
        <svg width="92" height="78" viewBox="0 0 92 78" fill="none" aria-hidden="true">
            <g stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
                <path d="M18 13h26l8 8h20a5 5 0 0 1 5 5v31H13V18a5 5 0 0 1 5-5Z" fill="var(--sj-accent-soft)" />
                <rect x="25" y="20" width="44" height="37" rx="4" fill="var(--sj-surface)" transform="rotate(-9 47 38.5)" />
                <path d="m29 43 8-10 9 9 10-7 10 8" />
                <circle cx="53" cy="28" r="3" fill="currentColor" />
                <path d="M10 40a4 4 0 0 1 4-5h23l7 6h35a4 4 0 0 1 4 5l-6 18a5 5 0 0 1-5 4H18a5 5 0 0 1-5-4Z" fill="var(--sj-accent-soft)" />
                <path d="M39 53h16M76 6v8m-4-4h8" />
            </g>
        </svg>
        <h2>{{ $t(filtered ? 'dashboard.noMatchingFiles' : 'dashboard.currentDirEmpty') }}</h2>
        <p v-if="filtered">{{ $t('dashboard.adjustSearchHint') }}</p>
        <router-link v-else to="/">
            <font-awesome-icon icon="upload" /> {{ $t('studio.upload') }}
        </router-link>
    </section>
</template>

<script setup>
defineProps({ filtered: Boolean });
</script>

<style scoped>
.empty-library {
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: clamp(260px, 42vh, 480px);
    background: var(--sj-surface);
    color: var(--sj-gold);
    border: 1px solid var(--sj-line);
    border-radius: var(--sj-radius);
}
.empty-library h2 { font-size: 18px; font-weight: 500; color: var(--sj-text); margin: 20px 0 16px; }
.empty-library p { margin: 0; font-size: 14px; color: var(--sj-muted); }
.empty-library a {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    padding: 11px 18px;
    border-radius: 9px;
    background: var(--sj-gold);
    color: var(--sj-on-gold);
    font-size: 14px;
    text-decoration: none;
}
</style>

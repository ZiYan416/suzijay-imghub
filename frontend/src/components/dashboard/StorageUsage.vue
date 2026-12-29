<template>
    <div class="usage" :aria-busy="loading" aria-live="polite">
        <div class="label">{{ zh ? '已用存储' : 'Storage used' }}</div>
        <div class="value">{{ displaySize }}</div>
        <button v-if="error" type="button" :title="error" @click="readUsage">
            {{ zh ? '读取失败，重试' : 'Unavailable · Retry' }}
        </button>
        <div v-else class="caption">{{ zh ? '按文件索引统计' : 'Indexed files' }}</div>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import i18n from '@/locales';
import fetchWithAuth from '@/utils/fetchWithAuth';
import { requireOk } from '@/utils/requestError';

const props = defineProps({ available: Boolean, updated: Number });
const locale = computed(() => i18n.global.locale);
const zh = computed(() => locale.value === 'zh-CN');
const size = ref(null);
const error = ref('');
const loading = ref(false);
const displaySize = computed(() => {
    if (loading.value) return '…';
    if (size.value === null) return '—';
    const gb = size.value >= 1024;
    const value = gb ? size.value / 1024 : size.value;
    return value.toLocaleString(locale.value, { maximumFractionDigits: 2 }) + (gb ? ' GB' : ' MB');
});

let request;
async function readUsage() {
    request?.abort();
    size.value = null;
    error.value = '';
    loading.value = props.available;
    if (!props.available) return;
    request = new AbortController();
    const { signal } = request;
    try {
        const response = await fetchWithAuth('/api/manage/quota', { signal });
        const result = await requireOk(response).json();
        if (result.success !== true || !Number.isFinite(result.totalSizeMB) || result.totalSizeMB < 0) {
            throw new Error('Invalid storage statistics');
        }
        if (!signal.aborted) size.value = result.totalSizeMB;
    } catch (cause) {
        if (!signal.aborted) error.value = cause.message;
    } finally {
        if (!signal.aborted) loading.value = false;
    }
}
watch(() => [props.available, props.updated], readUsage, { immediate: true });
onBeforeUnmount(() => request?.abort());
</script>

<style scoped>
.usage { flex: 1; min-width: 0; }
.label { font-size: 14px; font-weight: 500; margin-bottom: 8px; }
.value { font-size: 26px; font-weight: 550; line-height: 1.2; font-variant-numeric: tabular-nums; }
.caption, button { margin-top: 6px; font-size: 12px; line-height: 1.5; color: var(--sj-muted); }
button { border: none; background: none; padding: 0; color: var(--sj-gold); cursor: pointer; }
@media (max-width: 768px) {
    .label { font-size: 13px; }
    .value { font-size: 21px; }
}
</style>

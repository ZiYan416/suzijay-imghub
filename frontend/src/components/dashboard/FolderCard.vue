<template>
    <el-card class="img-card folder-card" shadow="never">
        <el-checkbox v-model="localSelected" @change="$emit('update:selected', localSelected)"></el-checkbox>
        <button type="button" class="folder-icon" :aria-label="folderName" @click="$emit('enter')">
            <svg class="folder-icon-svg" viewBox="0 0 68 54" fill="none" stroke="currentColor"
                stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 8a4 4 0 0 1 4-4h19l7 7h22a4 4 0 0 1 4 4v31H5Z" fill="var(--sj-accent-soft)"/>
                <path d="M9 18h51a4 4 0 0 1 4 5l-4 22a5 5 0 0 1-5 4H12a5 5 0 0 1-5-4L4 23a4 4 0 0 1 5-5Z" fill="var(--sj-surface)" />
                <path d="M27 29h14" stroke-linecap="round" />
            </svg>
        </button>
        <div class="card-bottom-overlay">
            <div class="file-name-row">
                <span class="file-name">{{ folderName }}</span>
            </div>
            <div v-if="showActions" class="action-bar">
                <div class="action-bar-left"></div>
                <div class="action-bar-right">
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.copyLink')" placement="top" :show-after="1000">
                        <button class="action-btn" @click.stop="$emit('copy')">
                            <font-awesome-icon icon="copy"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.moveFile')" placement="top" :show-after="1000">
                        <button class="action-btn" @click.stop="$emit('move')">
                            <font-awesome-icon icon="file-export"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.delete')" placement="top" :show-after="1000">
                        <button class="action-btn action-btn-danger" @click.stop="$emit('delete')">
                            <font-awesome-icon icon="trash-alt"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                </div>
            </div>
        </div>
    </el-card>
</template>

<script>
export default {
    name: 'FolderCard',
    props: {
        name: { type: String, required: true },
        selected: { type: Boolean, default: false },
        showActions: { type: Boolean, default: true },
        disableTooltip: { type: Boolean, default: false }
    },
    emits: ['update:selected', 'enter', 'copy', 'move', 'delete'],
    data() {
        return {
            localSelected: this.selected
        }
    },
    computed: {
        folderName() {
            const parts = this.name.split('/').filter(Boolean);
            return parts[parts.length - 1] || this.name;
        }
    },
    watch: {
        selected(val) {
            this.localSelected = val;
        }
    }
}
</script>

<style scoped>
.img-card {
    box-sizing: border-box;
    width: 100%;
    height: 22vh;
    content-visibility: auto;
    contain: layout paint style;
    contain-intrinsic-size: 260px;
    background-color: var(--glass-bg) !important;
    backdrop-filter: blur(20px) saturate(1.4);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    border: 1px solid var(--glass-border);
    border-radius: 8px;
    overflow: hidden;
    position: relative;
}
.img-card :deep(.el-card__body) {
    padding: 0;
    height: 100%;
    overflow: hidden;
}
.folder-card {
    cursor: pointer;
}
.folder-icon {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    background: var(--sj-inset);
    border: none;
    padding-bottom: 32px;
    color: var(--sj-gold);
    cursor: pointer;
}
.folder-icon-svg {
    width: clamp(42px, 5vw, 64px);
}
.card-bottom-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--sj-surface);
    border-top: 1px solid var(--sj-line);
    padding: 11px 12px;
    display: flex;
    flex-direction: column;
    gap: clamp(3px, 0.5vh, 6px);
    z-index: 10;
}
.file-name-row {
    display: flex;
    align-items: center;
    justify-content: center;
}
.file-name {
    color: var(--sj-text);
    font-size: 14px;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
}
.action-bar {
    position: absolute;
    bottom: calc(100% + 8px);
    right: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity var(--highlight-transition), transform 160ms ease-out;
    pointer-events: none;
}
.el-card:hover .action-bar {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
}
.action-bar-left, .action-bar-right {
    display: flex;
    align-items: center;
    gap: clamp(3px, 0.4vw, 6px);
}
.action-btn {
    width: clamp(24px, 2.5vw, 28px);
    height: clamp(24px, 2.5vw, 28px);
    border: none;
    border-radius: clamp(5px, 0.6vw, 8px);
    background: var(--sj-surface);
    color: var(--sj-text);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    font-size: clamp(11px, 1.1vw, 14px);
}
.action-btn:hover {
    background: var(--sj-accent-soft);
    transform: scale(1.08);
}
.action-btn:active {
    transform: scale(0.95);
}
.action-btn-danger:hover {
    background: rgba(239, 68, 68, 0.6);
}
@media (max-width: 768px) {
    .img-card {
        height: 148px;
        border-radius: 7px;
        contain-intrinsic-size: 148px;
    }

    .folder-icon-svg {
        width: 40px;
    }

    .card-bottom-overlay {
        padding: 8px;
    }

    .file-name {
        font-size: 12px;
    }

    .action-bar {
        display: none !important;
    }
}
@media (prefers-reduced-motion: reduce) {
    .action-bar {
        transition: none;
    }
}
</style>

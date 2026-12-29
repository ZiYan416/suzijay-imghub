<template>
    <el-dialog
        :model-value="show"
        :title="$t('uploadHistory.title')"
        width="min(920px, 94vw)"
        top="6vh"
        destroy-on-close
        class="upload-history"
        @update:model-value="!$event && $emit('close')"
    >
        <div class="history-toolbar">
            <span>{{ $t('uploadHistory.totalRecords', { count: totalCount }) }}</span>
            <button type="button" :aria-label="$t('uploadHistory.switchView')" :title="$t('uploadHistory.switchView')" @click="toggleViewMode">
                <el-icon><List v-if="viewMode === 'grid'" /><Grid v-else /></el-icon>
            </button>
            <button type="button" class="remove" :aria-label="$t('uploadHistory.clearRecords')" :title="$t('uploadHistory.clearRecords')"
                :disabled="!totalCount" @click="clearHistory">
                <el-icon><Delete /></el-icon>
            </button>
        </div>
        <div class="history-content" v-if="historyList.length" @scroll="handleScroll">
            <section v-for="group in groupedHistory" :key="group.date">
                <h3>{{ group.date }}</h3>
                <div :class="viewMode === 'grid' ? 'grid' : 'list'">
                    <article v-for="item in group.items" :key="item.time + item.url">
                        <div class="preview">
                            <img v-if="isImage(item)" :src="item.url" :alt="item.name" loading="lazy" @error="handleImageError" />
                            <video v-else-if="isVideo(item)" :src="item.url" muted preload="metadata"></video>
                            <el-icon v-else><Document /></el-icon>
                        </div>
                        <div class="details">
                            <strong :title="item.name">{{ item.name }}</strong>
                            <span v-if="viewMode === 'list'" :title="item.url">{{ item.url }}</span>
                            <time>{{ formatTime(item.time) }}</time>
                        </div>
                        <div class="history-actions">
                            <button type="button" :aria-label="zh ? '复制链接' : 'Copy link'" :title="zh ? '复制链接' : 'Copy link'" @click="copyLink(item.url)">
                                <el-icon><CopyDocument /></el-icon>
                            </button>
                            <button type="button" :aria-label="zh ? '打开文件' : 'Open file'" :title="zh ? '打开文件' : 'Open file'" @click="openLink(item.url)">
                                <el-icon><TopRight /></el-icon>
                            </button>
                            <button type="button" class="remove" :aria-label="zh ? '移除记录' : 'Remove record'" :title="zh ? '移除记录' : 'Remove record'" @click="deleteItem(item)">
                                <el-icon><Delete /></el-icon>
                            </button>
                        </div>
                    </article>
                </div>
            </section>
            <button v-if="hasMore" class="load-more" type="button" @click="loadMore">{{ zh ? '加载更多' : 'Load more' }}</button>
        </div>
        <div v-else class="empty-state">
            <el-icon><Clock /></el-icon>
            <p>{{ $t('uploadHistory.emptyHistory') }}</p>
        </div>
    </el-dialog>
</template>

<script>
import { isImageFile, isVideoFile } from '@/utils/mimeTypes'
import { getPreviewFallback } from '@/utils/assetCdn'

export default {
    name: 'UploadHistory',
    emits: ['close'],
    props: {
        show: {
            type: Boolean,
            default: false
        }
    },
    data() {
        return {
            allHistory: [], // 完整历史记录
            viewMode: 'grid', // 'grid' or 'list'
            pageSize: 30, // 每次加载数量
            visibleCount: 30,
        }
    },
    watch: {
        show(val) {
            if (val) {
                this.visibleCount = this.pageSize
                this.loadAllHistory()
            }
        }
    },
    computed: {
        zh() { return this.$i18n.locale === 'zh-CN' },
        totalCount() { return this.allHistory.length },
        historyList() { return this.allHistory.slice(0, this.visibleCount) },
        hasMore() {
            return this.historyList.length < this.totalCount
        },
        groupedHistory() {
            const groups = {}
            this.historyList.forEach(item => {
                const date = new Date(item.time)
                const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
                if (!groups[dateStr]) {
                    groups[dateStr] = []
                }
                groups[dateStr].push(item)
            })
            
            // Sort dates descending
            return Object.keys(groups).sort((a, b) => new Date(b) - new Date(a)).map(date => ({
                date,
                items: groups[date]
            }))
        }
    },
    mounted() {
        // Load view mode preference
        const savedMode = localStorage.getItem('historyViewMode')
        if (savedMode) {
            this.viewMode = savedMode
        }
    },
    methods: {
        loadAllHistory() {
            try {
                const history = JSON.parse(localStorage.getItem('uploadHistory') || '[]')
                // Sort by time desc
                this.allHistory = history.sort((a, b) => b.time - a.time)
            } catch (e) {
                console.error('Failed to load history', e)
                this.allHistory = []
            }
        },
        loadMore() {
            if (this.hasMore) this.visibleCount += this.pageSize
        },
        handleScroll(e) {
            const container = e.target
            const scrollTop = container.scrollTop
            const scrollHeight = container.scrollHeight
            const clientHeight = container.clientHeight
            
            // 距离底部 100px 时加载更多
            if (scrollHeight - scrollTop - clientHeight < 100) {
                this.loadMore()
            }
        },
        toggleViewMode() {
            this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid'
            localStorage.setItem('historyViewMode', this.viewMode)
        },
        clearHistory() {
            this.$confirm(this.$t('uploadHistory.clearConfirmMessage'), this.$t('uploadHistory.clearConfirmTitle'), {
                confirmButtonText: this.$t('uploadHistory.clearConfirmOk'),
                cancelButtonText: this.$t('uploadHistory.clearConfirmCancel'),
                type: 'warning'
            }).then(() => {
                this.allHistory = []
                localStorage.removeItem('uploadHistory')
                this.$message.success(this.$t('uploadHistory.recordsCleared'))
            }).catch(() => {})
        },
        deleteItem(item) {
            this.$confirm(this.$t('uploadHistory.deleteConfirmMessage'), this.$t('uploadHistory.clearConfirmTitle'), {
                confirmButtonText: this.$t('uploadHistory.clearConfirmOk'),
                cancelButtonText: this.$t('uploadHistory.clearConfirmCancel'),
                type: 'warning'
            }).then(() => {
                const remaining = this.allHistory.filter(record => record !== item)

                try {
                    localStorage.setItem('uploadHistory', JSON.stringify(remaining))
                    this.allHistory = remaining
                    this.$message.success(this.$t('uploadHistory.recordDeleted'))
                } catch (e) {
                    console.error('Failed to update history', e)
                }
            }).catch(() => {})
        },
        isImage: isImageFile,
        isVideo: isVideoFile,
        formatTime(timestamp) {
            const date = new Date(timestamp)
            const year = date.getFullYear()
            const month = String(date.getMonth() + 1).padStart(2, '0')
            const day = String(date.getDate()).padStart(2, '0')
            const hours = String(date.getHours()).padStart(2, '0')
            const minutes = String(date.getMinutes()).padStart(2, '0')
            const seconds = String(date.getSeconds()).padStart(2, '0')
            return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
        },
        copyLink(url) {
            navigator.clipboard.writeText(url).then(() => {
                this.$message.success(this.$t('uploadHistory.linkCopied'))
            }).catch(() => {
                this.$message.error(this.$t('uploadHistory.copyFailed'))
            })
        },
        openLink(url) {
            window.open(url, '_blank', 'noopener')
        },
        handleImageError(e) {
            const fallback = getPreviewFallback(e.target.getAttribute('src'), require('@/assets/404.png'))
            if (fallback) e.target.src = fallback
        }
    }
}
</script>

<style scoped>
.history-toolbar, .history-actions, .list article { display: flex; align-items: center; gap: 6px; }
.history-toolbar { padding-bottom: 10px; border-bottom: 1px solid var(--sj-line); }
.history-toolbar span { flex: 1; font-size: 13px; text-align: left; color: var(--sj-muted); }
.history-content {
    max-height: calc(84dvh - 140px);
    overflow: auto;
    text-align: left;
    padding: 0 8px 8px 0;
    color: var(--sj-text);
}
.history-content h3 { font-size: 15px; margin: 22px 0 12px; font-weight: 600; }
button {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    color: var(--sj-muted);
    background: none;
    cursor: pointer;
    font-size: 17px;
    padding: 0;
    border: 0;
    border-radius: 7px;
}
button:disabled { opacity: .4; cursor: default; }
button:not(:disabled):hover { background: var(--sj-accent-soft); color: var(--sj-gold); }
button.remove:not(:disabled):hover { color: var(--el-color-danger); }
button:focus-visible { outline: 2px solid var(--sj-gold); }
.grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(175px,1fr)); gap: 14px; }
.grid article { background: var(--sj-surface); border: 1px solid var(--sj-line); border-radius: 12px; overflow: hidden; min-width: 0; }
.preview { background: var(--sj-inset); display: grid; place-items: center; overflow: hidden; }
.grid .preview { aspect-ratio: 1.4; }
.preview img, .preview video { width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: cover; }
.preview .el-icon { color: var(--sj-muted); font-size: 26px; }
.grid .details { padding: 12px 12px 6px; }
.details strong, .details span, .details time { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.details strong { font-weight: 500; }
.details span, .details time { font-size: 12px; color: var(--sj-muted); margin-top: 4px; }
.grid .history-actions { justify-content: space-between; padding: 0 6px 6px; }
.list article { padding: 10px 0; border-bottom: 1px solid var(--sj-line); }
.list .preview { width: 54px; height: 54px; border-radius: 6px; }
.list .details { flex: 1; min-width: 0; margin-inline: 8px; }
.empty-state { text-align: center; padding-block: 10vh; color: var(--sj-muted); }
.empty-state .el-icon { font-size: 32px; color: var(--sj-gold); }
.load-more { width: 100%; font-size: 14px; margin-top: 18px; }
@media (max-width: 560px) {
    .grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; }
    .grid .details { padding: 10px 8px 2px; }
    .history-actions { gap: 0; }
    .history-actions button { width: 32px; }
    .list .preview { width: 42px; height: 42px; }
    .list .details { margin-inline: 2px; }
}
</style>

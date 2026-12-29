<template>
    <div class="upload-list-item">
        <a :href="file.url" target="_blank" rel="noopener" class="upload-list-item-preview" :aria-label="file.name">
            <!-- 视频 -->
            <video
                v-if="isVideo(file)"
                :src="file.url"
                autoplay
                muted
                playsinline
                loop
            >
                Your browser does not support the video tag.
            </video>
            <!-- 图片 -->
            <img
                v-else-if="isImage(file)"
                :src="file.url"
                :alt="file.name"
                @error="$emit('preview-error', file)"
            />
            <!-- 其他文件 -->
            <div v-else class="upload-list-item-placeholder">
                <font-awesome-icon icon="file" class="file-icon"></font-awesome-icon>
            </div>
        </a>
        <div class="upload-list-item-content">
            <div
                class="upload-list-item-name-wrapper"
                tabindex="0"
                :aria-label="$t('uploadForm.fileInformation')"
                @wheel="scrollHorizontally"
            >
                <div class="upload-list-item-heading-track">
                    <span class="upload-list-item-name" :title="file.name" tabindex="0" @wheel="scrollHorizontally">{{ file.name }}</span>
                    <span class="upload-file-badge upload-file-badge-mime" :class="{ 'upload-file-badge-converted': isWebpConverted }" :title="mimeTitle">
                        <el-icon v-if="isWebpConverted" :aria-label="$t('uploadForm.webpConversionSuccess')"><CircleCheck /></el-icon>
                        <span class="upload-file-mime-text" :title="mimeTitle" tabindex="0" @wheel="scrollHorizontally">{{ mimeType }}</span>
                    </span>
                    <span
                        v-if="formattedSize"
                        class="upload-file-badge upload-file-badge-size"
                        :class="{ 'upload-file-badge-compressed': savedPercent !== null }"
                        :title="savedPercent !== null ? compressionTitle : $t('uploadForm.fileSizeLabel', { size: formattedSize })"
                    >
                        {{ formattedSize }}
                        <span v-if="compressionLabel" class="upload-file-size-reduction">
                            <font-awesome-icon icon="arrow-down" aria-hidden="true" />
                            {{ compressionLabel }}
                        </span>
                    </span>
                </div>
            </div>
            <div class="upload-list-item-url" v-if="file.status === 'done' || file.status === 'success'">
                <button v-for="format in links" :key="format.label" type="button"
                    :title="format.url" :aria-label="copyLabel + ' ' + format.label" @click="copyLink(format.url)">
                    <span>{{ format.label }}</span><code>{{ format.url }}</code>
                </button>
            </div>
            <div class="upload-list-item-progress" v-else>
                <el-progress :percentage="file.progreess" :status="file.status === 'exception' ? 'exception' : undefined" :show-text="false"/>
            </div>
        </div>
        <div class="upload-list-item-action">
            <button class="file-action" type="button" :aria-label="copyLabel" :title="copyLabel"
                :disabled="file.status !== 'success' && file.status !== 'done'" @click="$emit('copy', file)">
                <el-icon><Link /></el-icon>
            </button>
            <button class="file-action remove" type="button" :aria-label="removeLabel" :title="removeLabel" @click="$emit('remove', file)">
                <el-icon><Delete /></el-icon>
            </button>
        </div>
    </div>
</template>

<script>
import { Link, Delete, CircleCheck } from '@element-plus/icons-vue'
import { getFileMimeType, isImageFile, isVideoFile, normalizeMimeType } from '@/utils/mimeTypes'

export default {
    name: 'UploadFileItem',
    components: { Link, Delete, CircleCheck },
    props: {
        file: { type: Object, required: true }
    },
    emits: ['copy', 'remove', 'preview-error'],
    computed: {
        mimeType() {
            return normalizeMimeType(getFileMimeType(this.file))
        },
        isWebpConverted() {
            return this.file.convertedToWebp === true && this.mimeType === 'image/webp'
        },
        mimeTitle() {
            return this.isWebpConverted ? `${this.mimeType} · ${this.$t('uploadForm.webpConversionSuccess')}` : this.mimeType
        },
        formattedSize() {
            return this.formatSize(this.file.size)
        },
        savedPercent() {
            const { size, originalSize } = this.file
            if (!Number.isFinite(size) || !Number.isFinite(originalSize) || size < 0 || originalSize <= 0 || size >= originalSize) return null
            const percent = (1 - size / originalSize) * 100
            return percent < 0.1 ? '<0.1' : String(Math.round(percent * 10) / 10)
        },
        compressionLabel() {
            return this.savedPercent === null ? '' : `${this.savedPercent}%`
        },
        compressionTitle() {
            return this.$t('uploadForm.localSizeReduction', {
                before: this.formatSize(this.file.originalSize),
                after: this.formattedSize,
                percent: this.savedPercent,
            })
        },
        links() {
            return [
                { label: 'URL', url: this.file.finalURL },
                { label: 'Markdown', url: this.file.mdURL },
                { label: 'HTML', url: this.file.htmlURL },
                { label: 'BBCode', url: this.file.ubbURL }
            ]
        },
        copyLabel() {
            return this.$i18n.locale === 'zh-CN' ? '复制链接' : 'Copy link'
        },
        removeLabel() {
            return this.$i18n.locale === 'zh-CN' ? '从列表移除' : 'Remove from list'
        }
    },
    methods: {
        isImage: isImageFile,
        isVideo: isVideoFile,
        formatSize(bytes) {
            if (!Number.isFinite(bytes) || bytes < 0) return ''
            if (bytes === 0) return '0 B'
            const units = ['B', 'KB', 'MB', 'GB', 'TB']
            const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
            return `${Number((bytes / (1024 ** index)).toFixed(index === 0 ? 0 : 2))} ${units[index]}`
        },
        scrollHorizontally(event) {
            const element = event.currentTarget
            if (element.scrollWidth <= element.clientWidth || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
            const next = Math.max(0, Math.min(element.scrollLeft + event.deltaY, element.scrollWidth - element.clientWidth))
            if (next === element.scrollLeft) return
            event.preventDefault()
            event.stopPropagation()
            element.scrollLeft = next
        },
        copyLink(url) {
            navigator.clipboard.writeText(url)
                .then(() => {
                    this.$message({ type: 'success', message: this.$t('uploadForm.copySuccess') })
                })
                .catch(() => {
                    this.$message({ type: 'error', message: this.$t('uploadForm.copyFailed') })
                })
        }
    }
}
</script>

<style scoped>
.upload-list-item {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 18px;
    border-top: 1px solid var(--sj-line);
    padding: 18px 6px 18px 0;
}
.upload-list-item-preview {
    display: grid;
    place-items: center;
    flex: 0 0 96px;
    min-width: 0;
    aspect-ratio: 1;
    overflow: hidden;
    background: var(--sj-inset);
    border-radius: 10px;
    color: var(--sj-muted);
}
.upload-list-item-preview img, .upload-list-item-preview video {
    width: 100%;
    height: 100%;
    object-fit: cover;
}
.upload-list-item-content { flex: 1; min-width: 0; }
.upload-list-item-name-wrapper { overflow-x: auto; scrollbar-width: thin; margin-bottom: 9px; }
.upload-list-item-heading-track, .upload-file-badge, .upload-file-size-reduction, .upload-list-item-action {
    display: flex;
    align-items: center;
    gap: 8px;
}
.upload-list-item-heading-track {
    width: max-content;
    min-height: 26px;
    line-height: 1.4;
    font-size: 14px;
}
.upload-list-item-name { font-weight: 600; max-width: 40vw; }
.upload-list-item-name, .upload-file-mime-text {
    overflow-x: auto;
    scrollbar-width: none;
    white-space: nowrap;
}
.upload-file-badge { font-size: 12px; color: var(--sj-muted); gap: 5px; }
.upload-file-badge-converted, .upload-file-size-reduction { color: var(--sj-gold); }
.upload-file-size-reduction { gap: 3px; }
.upload-list-item-url {
    display: grid;
    grid-template-columns: repeat(2, minmax(0,1fr));
    gap: 6px 10px;
}
.upload-list-item button {
    display: flex;
    align-items: center;
    border-radius: 7px;
    font: inherit;
    color: var(--sj-muted);
    background: var(--sj-inset);
    border: 1px solid transparent;
    min-width: 0;
    cursor: pointer;
}
.upload-list-item button:disabled { opacity: .45; cursor: default; }
.upload-list-item button:not(:disabled):hover { color: var(--sj-gold); border-color: var(--sj-gold); }
.upload-list-item-url button { padding: 8px 12px; gap: 10px; }
.upload-list-item-url span { color: var(--sj-text); font-size: 12px; font-weight: 500; }
.upload-list-item-url code { font-size: 12px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.upload-list-item-progress { margin-block: 10px; }
.upload-list-item-action { flex-direction: column; }
.file-action { width: 36px; height: 36px; justify-content: center; }
.upload-list-item .file-action.remove:hover { color: var(--el-color-danger); border-color: var(--el-color-danger); }
.upload-list-item :focus-visible { outline: 2px solid var(--sj-gold); outline-offset: -2px; }
@media (max-width: 760px) {
    .upload-list-item { padding-right: 0; gap: 10px; }
    .upload-list-item-preview { flex-basis: 46px; }
    .upload-list-item-url button { justify-content: center; padding: 10px 0; }
    .upload-list-item-url code { display: none; }
    .upload-list-item-name { max-width: 32vw; }
}
</style>

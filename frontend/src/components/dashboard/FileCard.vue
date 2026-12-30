<template>
    <el-card class="img-card" shadow="never">
        <el-checkbox v-model="localSelected" :aria-label="displayName" @change="$emit('update:selected', localSelected)"></el-checkbox>
        <div class="file-short-info">
            <div v-if="item.metadata?.ListType === 'White'" class="success-tag">{{ channelTag }}</div>
            <div v-else-if="item.metadata?.ListType === 'Block' || item.metadata?.Label === 'adult'" class="fail-tag">{{ channelTag }}</div>
            <div v-else class="success-tag">{{ channelTag }}</div>
            <div v-if="expiresAt !== null" class="expiry-tag" :class="`expiry-${expiryState}`" :title="expiryTitle">
                <font-awesome-icon icon="clock"></font-awesome-icon>
            </div>
            <div v-if="item.metadata?.Tags && item.metadata?.Tags.length > 0" class="primary-tag">
                <font-awesome-icon icon="tag" style="margin-right: 3px; font-size: 12px;"></font-awesome-icon>
                {{ item.metadata.Tags[0] }}
                <span v-if="item.metadata.Tags.length > 1" style="margin-left: 2px;">
                    (+{{ item.metadata.Tags.length - 1 }})
                </span>
            </div>
        </div>
        
        <!-- 视频预览 -->
        <template v-if="isVideo">
            <div v-if="videoLoading" class="skeleton-wrapper"></div>
            <button v-else-if="videoError" type="button" class="error-wrapper" :aria-label="$t('dashboard.detail')" @click="$emit('detail')">
                <font-awesome-icon icon="exclamation-triangle" class="error-icon"/>
                <span class="error-text">{{ $t('dashboard.loadFailed') }}</span>
            </button>
            <video 
                v-show="!videoLoading && !videoError"
                :src="fileLink" 
                muted 
                loop 
                preload="metadata" 
                class="video-preview" 
                @click="handleVideoClick"
                @mouseenter="handleVideoHover($event, true)" 
                @mouseleave="handleVideoHover($event, false)"
                @fullscreenchange="handleFullscreenChange"
                @webkitfullscreenchange="handleFullscreenChange"
                @loadeddata="videoLoading = false"
                @error="handleVideoError"
            ></video>
        </template>
        
        <!-- 音频预览 -->
        <button v-else-if="isAudio" type="button" class="file-preview audio-card-preview"
            :aria-label="$t('dashboard.detail') + ' ' + displayName" @click="$emit('detail')">
            <font-awesome-icon icon="music" class="file-icon audio-icon"/>
        </button>
        
        <!-- 图片预览 -->
        <el-image 
            v-else-if="isImage"
            :src="fileLink"
            :alt="item.metadata?.Description || displayName"
            role="button" tabindex="0" :aria-label="$t('dashboard.preview') + ' ' + displayName"
            @keydown.enter.prevent="$emit('preview')"
            @keydown.space.prevent="$emit('preview')"
            @click="$emit('preview')"
            fit="cover" 
            lazy 
            decoding="async"
            class="image-preview"
        >
            <template #placeholder>
                <div class="skeleton-wrapper"></div>
            </template>
            <template #error>
                <div class="error-wrapper" @click.stop="$emit('detail')">
                    <font-awesome-icon icon="image" class="error-icon"/>
                    <span class="error-text">{{ $t('dashboard.loadFailed') }}</span>
                </div>
            </template>
        </el-image>
        
        <!-- 其他文件 -->
        <div v-else class="file-preview">
            <font-awesome-icon icon="file" class="file-icon"/>
        </div>
        
        <!-- 底部覆盖层 -->
        <div class="card-bottom-overlay">
            <div class="file-name-row">
                <button type="button" class="file-name" :title="displayName" @click.stop="$emit('detail')">{{ displayName }}</button>
            </div>
            <div class="action-bar">
                <div class="action-bar-left">
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.detail')" placement="top" :show-after="1000">
                        <button class="action-btn" type="button" :aria-label="$t('dashboard.detail')" @click.stop="$emit('detail')">
                            <font-awesome-icon icon="info-circle"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                </div>
                <div class="action-bar-right">
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.moveFile')" placement="top" :show-after="1000">
                        <button class="action-btn" type="button" :aria-label="$t('dashboard.moveFile')" @click.stop="$emit('move')">
                            <font-awesome-icon icon="file-export"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.delete')" placement="top" :show-after="1000">
                        <button class="action-btn action-btn-danger" type="button" :aria-label="$t('dashboard.delete')" @click.stop="$emit('delete')">
                            <font-awesome-icon icon="trash-alt"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.downloadFile')" placement="top" :show-after="1000">
                        <button class="action-btn" type="button" :aria-label="$t('dashboard.downloadFile')" @click.stop="$emit('download')">
                            <font-awesome-icon icon="download"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                    <el-tooltip :disabled="disableTooltip" :content="$t('dashboard.copyLink')" placement="top" :show-after="1000">
                        <button class="action-btn" type="button" :aria-label="$t('dashboard.copyLink')" @click.stop="$emit('copy')">
                            <font-awesome-icon icon="copy"></font-awesome-icon>
                        </button>
                    </el-tooltip>
                </div>
            </div>
        </div>
    </el-card>
</template>

<script>
import { useExpiryClock } from '@/utils/dashboard/useExpiryClock';
import { isImageFile, isVideoFile, isAudioFile } from '@/utils/mimeTypes';
import { formatExpiresAt, getExpiresAt, getExpiryState } from '@/utils/fileExpiry';

export default {
    name: 'FileCard',
    setup() {
        return { expiryNow: useExpiryClock() };
    },
    props: {
        item: { type: Object, required: true },
        selected: { type: Boolean, default: false },
        fileLink: { type: String, required: true },
        disableTooltip: { type: Boolean, default: false }
    },
    emits: ['update:selected', 'preview', 'detail', 'copy', 'move', 'delete', 'download'],
    data() {
        return {
            localSelected: this.selected,
            videoLoading: true,
            videoError: false
        }
    },
    computed: {
        expiresAt() {
            return getExpiresAt(this.item?.metadata);
        },
        expiryState() {
            return getExpiryState(this.expiresAt, this.expiryNow);
        },
        expiryTitle() {
            if (this.expiresAt === null) return '';
            const time = formatExpiresAt(this.expiresAt, this.$i18n?.locale);
            if (this.expiryState === 'expired') return `${time} · ${this.$t('fileExpiry.expiredWaiting')}`;
            return this.$t(this.expiryState === 'soon' ? 'fileExpiry.expiresSoon' : 'fileExpiry.badge', { time });
        },
        channelTag() {
            return this.item.channelTag || '';
        },
        isVideo() {
            return isVideoFile(this.item);
        },
        isAudio() {
            return isAudioFile(this.item);
        },
        isImage() {
            return isImageFile(this.item);
        },
        displayName() {
            const fileName = this.item.metadata?.FileName || this.item.name || '';
            const parts = fileName.split('/');
            return parts[parts.length - 1];
        }
    },
    watch: {
        selected(val) {
            this.localSelected = val;
        },
        fileLink() {
            // 链接变化时重置加载状态
            this.videoLoading = true;
            this.videoError = false;
        }
    },
    methods: {
        handleVideoError() {
            this.videoLoading = false;
            this.videoError = true;
        },
        handleVideoClick(e) {
            const video = e.target;
            if (video.requestFullscreen) {
                video.requestFullscreen();
            } else if (video.webkitRequestFullscreen) {
                video.webkitRequestFullscreen();
            } else if (video.mozRequestFullScreen) {
                video.mozRequestFullScreen();
            } else if (video.msRequestFullscreen) {
                video.msRequestFullscreen();
            }
        },
        handleFullscreenChange(e) {
            const video = e.target;
            const isFullscreen = document.fullscreenElement || 
                                 document.webkitFullscreenElement ||
                                 document.mozFullScreenElement ||
                                 document.msFullscreenElement;
            
            if (isFullscreen) {
                // 进入全屏：取消静音和循环
                video.muted = false;
                video.loop = false;
            } else {
                // 退出全屏：恢复静音和循环，暂停并重置
                video.muted = true;
                video.loop = true;
                video.pause();
                video.currentTime = 0;
            }
        },
        handleVideoHover(e, isEnter) {
            const video = e.target;
            if (isEnter) {
                video.play().catch(() => {});
            } else {
                video.pause();
                video.currentTime = 0;
            }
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
/* 顶部标签区柔和遮罩(从顶部往下淡出) */
.img-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 45%;
    background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35) 0%, rgba(0, 0, 0, 0.12) 50%, transparent 100%);
    pointer-events: none;
    z-index: 5;
}
.img-card :deep(.el-card__body) {
    padding: 0;
    height: 100%;
    overflow: hidden;
}
.image-preview, .video-preview {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: var(--image-preview-filter);
    cursor: pointer;
}
.file-short-info {
    position: absolute;
    z-index: 10;
    top: 9px;
    left: 9px;
    max-width: calc(100% - 54px);
    pointer-events: none;
    display: flex;
    gap: 5px;
    align-items: start;
}
.success-tag, .fail-tag {
    background-color: rgb(12 18 30 / 66%);
    color: #fff;
    border: 1px solid rgb(255 255 255 / 22%);
    padding: 3px 8px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 550;
    line-height: 1.2;
}
.fail-tag { background-color: #b62c32; }
.expiry-tag {
    --expiry-color: var(--el-color-success);
    background-color: var(--expiry-color);
    color: rgba(255, 255, 255, 0.95);
    border: 1px solid var(--expiry-color);
    padding: 3px 6px;
    border-radius: 6px;
    font-size: 11px;
    line-height: 1.2;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}
.expiry-tag.expiry-soon {
    --expiry-color: var(--el-color-warning);
}
.expiry-tag.expiry-expired {
    --expiry-color: var(--el-color-danger);
}
.primary-tag {
    background-color: rgba(250, 82, 194, 0.6);
    color: rgba(255, 255, 255, 0.95);
    border: 1px solid rgba(250, 82, 194, 0.7);
    padding: 3px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 500;
    display: flex;
    align-items: center;
    height: auto;
    line-height: 1.2;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}
.file-preview {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
}
.file-icon {
    opacity: 0.6;
    font-size: clamp(40px, 4vw, 64px);
}
.audio-icon {
    color: var(--el-color-primary);
    opacity: 0.8;
}
.audio-card-preview {
    cursor: pointer;
    background: none;
    border: none;
}
.card-bottom-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 30px 10px 10px;
    background: linear-gradient(transparent, rgb(0 0 0 / 66%));
    pointer-events: none;
    transform: translateY(32px);
    transition: transform .19s ease-out;
    display: flex;
    flex-direction: column;
    gap: 4px;
    z-index: 8;
}
.img-card:is(:hover, :focus-within) .card-bottom-overlay {
    transform: none;
}
.img-card:has(.image-preview :focus-visible) {
    outline: 3px solid var(--sj-focus);
    outline-offset: 2px;
}
.file-name-row button:focus-visible, .action-bar button:focus-visible {
    outline: 2px solid white;
    outline-offset: 0;
}
.file-name-row {
    display: flex;
    align-items: center;
    justify-content: center;
}
.file-name {
    cursor: pointer;
    pointer-events: auto;
    font: inherit;
    background: transparent;
    border: 0;
    padding: 3px 6px;
    border-radius: 6px;
    color: white;
    font-size: clamp(10px, 1.1vw, 14px);
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}
.action-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity var(--highlight-transition), transform 160ms ease-out;
    pointer-events: none;
}
.img-card:is(:hover, :focus-within) .action-bar {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
}
.action-bar-left, .action-bar-right {
    display: flex;
    align-items: center;
    gap: 3px;
}
.action-btn {
    width: clamp(24px, 2.5vw, 28px);
    height: 28px;
    border: none;
    border-radius: clamp(5px, 0.6vw, 8px);
    background: rgba(255, 255, 255, 0.15);
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    font-size: clamp(11px, 1.1vw, 14px);
}
.action-btn:hover {
    background: rgba(255, 255, 255, 0.25);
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

    .file-short-info {
        gap: 3px;
        max-width: calc(100% - 38px);
    }

    .success-tag,
    .fail-tag,
    .primary-tag {
        max-width: 72px;
        padding: 2px 5px;
        border-radius: 5px;
        font-size: 9px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .card-bottom-overlay {
        transform: none;
        padding: 22px 6px 6px;
    }

    .file-name {
        font-size: 11px;
    }

    .file-icon {
        font-size: 34px;
    }

    .action-bar {
        display: none !important;
    }
}

/* 骨架图加载动画 */
@keyframes skeleton-shimmer {
    0% {
        background-position: -200% 0;
    }
    100% {
        background-position: 200% 0;
    }
}

.skeleton-wrapper {
    width: 100%;
    height: 100%;
    background: linear-gradient(
        90deg,
        var(--skeleton-bg-color) 25%,
        color-mix(in srgb, var(--skeleton-bg-color) 70%, var(--skeleton-shimmer-color)) 50%,
        var(--skeleton-bg-color) 75%
    );
    background-size: 200% 100%;
    animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

/* 加载失败提示 */
.error-wrapper {
    border: 0;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: var(--skeleton-bg-color);
    cursor: pointer;
    gap: 8px;
}
.error-icon {
    font-size: 32px;
    color: var(--el-color-warning);
    opacity: 0.7;
}
.error-text {
    font-size: 12px;
    color: var(--el-text-color-secondary);
}
@media (prefers-reduced-motion: reduce) {
    .action-bar {
        transition: none;
    }
}
</style>

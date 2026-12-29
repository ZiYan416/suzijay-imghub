<template>
    <div class="upload-form">
        <textarea
            ref="clipboardPasteReceiver"
            class="clipboard-paste-receiver"
            tabindex="-1"
            aria-hidden="true"
        ></textarea>
        <section class="upload-panel" data-entry="up">
            <div class="upload-toolbar">
                <slot name="methods" />
                <button v-if="uploadMethod === 'default'" class="choose-folder" type="button"
                    :aria-label="$t('upload.selectFolderUpload')" :title="$t('upload.selectFolderUpload')"
                    @click="openFolderPicker">
                    <el-icon><FolderAdd /></el-icon><span>{{ zh ? '上传文件夹' : 'Upload folder' }}</span>
                </button>
                <input ref="folderInput" class="folder-input" type="file" webkitdirectory directory multiple
                    @change="handleFolderSelection" />
            </div>
            <div
                v-if="uploadMethod === 'default'"
                class="drop-area"
                :class="{ dragging }"
                @dragover.prevent="dragging = true"
                @dragleave.self="dragging = false"
                @drop.stop.prevent="dragging = false; handleDrop($event)"
            >
                <el-upload
                    class="upload-card"
                    multiple
                    :http-request="uploadFile"
                    :on-success="handleSuccess"
                    :on-error="handleError"
                    :before-upload="beforeUpload"
                    :on-progress="handleProgress"
                    :file-list="fileList"
                    :show-file-list="false"
                >
                    <svg class="orbital-icon" viewBox="0 0 192 118" fill="none" aria-hidden="true">
                        <path d="M12 64h168M96 4v110" stroke="currentColor" stroke-dasharray="1 6" opacity=".34" />
                        <circle cx="96" cy="59" r="52" stroke="currentColor" stroke-dasharray="1 6" opacity=".5" />
                        <ellipse cx="96" cy="59" rx="85" ry="21" transform="rotate(-21 96 59)" stroke="currentColor" opacity=".56" />
                        <circle cx="96" cy="59" r="40" fill="var(--sj-surface)" stroke="currentColor" />
                        <circle cx="96" cy="59" r="36" fill="var(--sj-accent-soft)" />
                        <g stroke="currentColor" stroke-linecap="round" stroke-width="2.2" stroke-linejoin="round">
                            <path d="M96 64V40m-10 10 10-10 10 10M78 62v9a4 4 0 0 0 4 4h28a4 4 0 0 0 4-4v-9" />
                        </g>
                        <g fill="currentColor">
                            <circle cx="42" cy="95" r="3.6"/>
                            <circle cx="145" cy="24" r="2"/>
                            <path d="M41 23c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8Zm113 48c1 4 2 5 6 6-4 .8-5 2-6 6-.8-4-2-5-6-6 4-1 5-2 6-6Z"/>
                        </g>
                    </svg>
                    <strong class="touch-title">{{ zh ? '点按选择文件' : 'Tap to select files' }}</strong>
                    <strong class="drop-title">{{ dragging ? (zh ? '松开即可上传' : 'Release to upload') : (zh ? '拖放文件到这里' : 'Drop files here') }}</strong>
                    <span class="touch-hint">{{ zh ? '可同时选择多个文件' : 'Select one or more files' }}</span>
                    <span class="paste-hint">
                        {{ zh ? '支持批量上传，也可按' : 'Upload multiple files or press' }}
                        <kbd>{{ pasteShortcut }}</kbd> {{ zh ? '粘贴' : 'to paste' }}
                    </span>
                    <span class="choose-files"><el-icon><Plus /></el-icon>{{ zh ? '选择文件' : 'Choose files' }}</span>
                </el-upload>
            </div>
            <div v-else class="paste-card">
                <el-input v-model="pastedUrls" class="url-input" type="textarea"
                    :placeholder="$t('upload.pasteUrlPlaceholder')" :aria-label="$t('upload.pasteUrlPlaceholder')" />
                <div class="paste-actions">
                    <el-segmented v-model="pasteUploadMethod"
                        :aria-label="$t('upload.switchUploadMethod')"
                        :options="[
                            { value: 'save', label: $t('upload.pasteSave') },
                            { value: 'external', label: $t('upload.pasteExternal') }
                        ]"
                    />
                    <el-button type="primary" :disabled="!pastedUrls.trim()" @click="handleUploadPasteUrls">
                        {{ $t('upload.pasteUploadBtn') }}
                    </el-button>
                </div>
            </div>
            <p v-if="expiryHint" class="expiry"><el-icon><Clock /></el-icon>{{ expiryHint }}</p>
        </section>
        <slot name="options" />
        <section v-if="fileList.length" class="results">
            <div class="results-heading">
                <h2>{{ zh ? '本次上传' : 'Uploads' }}</h2>
                <div class="counts" role="status">
                    <span v-if="uploadingCount + waitingCount">{{ zh ? '进行中' : 'In progress' }} {{ uploadingCount + waitingCount }}</span>
                    <span>{{ zh ? '完成' : 'Completed' }} {{ uploadSuccessCount }}</span>
                    <span v-if="uploadErrorCount" class="error">{{ zh ? '失败' : 'Failed' }} {{ uploadErrorCount }}</span>
                </div>
                <div class="actions">
                    <el-dropdown split-button trigger="click" :disabled="!uploadSuccessCount" @click="copyAll()" @command="copyAll">
                        <el-icon><CopyDocument /></el-icon>{{ zh ? '复制全部' : 'Copy all' }} · {{ defaultCopyFormat.label }}
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item v-for="format in alternativeCopyFormats" :key="format.value" :command="format.value">
                                    {{ format.label }}
                                </el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                    <el-dropdown trigger="click">
                        <button class="actions-more" type="button" :aria-label="zh ? '更多上传操作' : 'More upload actions'">
                            <el-icon><MoreFilled /></el-icon>
                        </button>
                        <template #dropdown>
                            <el-dropdown-menu>
                                <el-dropdown-item :disabled="!uploadErrorCount" @click="retryError">{{ $t('upload.retryFailed') }}</el-dropdown-item>
                                <el-dropdown-item>
                                    <span class="auto-retry">
                                        {{ $t('uploadForm.autoRetry') }}
                                        <el-switch v-model="autoReUpload" :aria-label="$t('uploadForm.autoRetry')" @change="handleAutoRetryChange" size="small" />
                                    </span>
                                </el-dropdown-item>
                                <el-dropdown-item divided :disabled="!uploadSuccessCount" @click="clearSuccessList">{{ $t('upload.clearUploaded') }}</el-dropdown-item>
                                <el-dropdown-item @click="clearFileList">{{ $t('upload.clearAll') }}</el-dropdown-item>
                            </el-dropdown-menu>
                        </template>
                    </el-dropdown>
                </div>
            </div>
            <el-scrollbar ref="scrollContainer" max-height="540px">
                <UploadFileItem
                    v-for="file in fileList.slice().reverse()"
                    :key="file.uid"
                    :file="file"
                    @copy="handleCopy"
                    @remove="handleRemove"
                    @preview-error="handlePreviewError"
                />
            </el-scrollbar>
        </section>
    </div>
</template>

<script>
import axios from '@/utils/axios'
import { startTask } from '@/utils/toast'
import * as imageConversion from 'image-conversion'
import { mapGetters } from 'vuex'
import { buildFileUrls, updateFileListUrls, getUrlByFormat } from '@/utils/upload/urlBuilder'
import { databaseErrorMessage, requestErrorMessage } from '@/utils/requestError'
import { isUploadFormatError } from '@/utils/upload/fileFormat'
import { computeSha256 } from '@/utils/upload/sha256'
import { expireQuery } from '@/utils/fileExpiry'
import { isAnimatedImage } from '@/utils/upload/animatedImage'
import { ensureFileType, getFileExtension, getFileTypeCategory, normalizeMimeType, resolveFileType } from '@/utils/mimeTypes'
import {
    collectFilesFromDataTransferItems,
    filesToUploadEntries,
    getRelativeDirectory,
    joinUploadFolder
} from '@/utils/upload/directoryTraversal'
import UploadFileItem from '@/components/upload/UploadFileItem.vue'
import { getPreviewFallback } from '@/utils/assetCdn'

function notifyUpload(fileItem, notify, type, message) {
    if (fileItem.mergeTask) {
        fileItem.mergeTask.finish(type, message)
        delete fileItem.mergeTask
    } else {
        notify[type](message)
    }
}

const COPY_FORMATS = [
    { value: 'url', label: 'URL' },
    { value: 'md', label: 'Markdown' },
    { value: 'html', label: 'HTML' },
    { value: 'ubb', label: 'BBCode' }
]

export default {
name: 'UploadForm',
components: {
    UploadFileItem
},
props: {
    selectedUrlForm: {
        type: String,
        default: 'url',
        required: false
    },
    customerCompress: {
        type: Boolean,
        default: true,
        required: false
    },
    compressQuality: {
        type: Number,
        default: 4,
        required: false
    },
    compressBar: {
        type: Number,
        default: 5,
        required: false
    },
    serverCompress: {
        type: Boolean,
        default: true,
        required: false
    },
    uploadChannel: {
        type: String,
        default: 'telegram',
        required: false
    },
    channelName: {
        type: String,
        default: '',
        required: false
    },
    uploadNameType: {
        type: String,
        default: 'default',
        required: false
    },
    useCustomUrl: {
        type: String,
        default: 'false',
        required: false
    },
    customUrlPrefix: {
        type: String,
        default: '',
        required: false
    },
    autoRetry: {
        type: Boolean,
        default: true,
        required: false
    },
    urlPrefix: {
        type: String,
        default: '',
        required: false
    },
    uploadMethod: {
        type: String,
        default: 'default',
        required: false
    },
    uploadFolder: {
        type: String,
        default: '',
        required: false
    },
    convertToWebp: {
        type: Boolean,
        default: false,
        required: false
    },
    // 文件有效期选项，为空时不发送（由后端使用默认值）
    expire: {
        type: String,
        default: '',
        required: false
    },
    expiryHint: {
        type: String,
        default: '',
        required: false
    }
},
data() {
    return {
        fileList: [],
        uploading: false,
        maxUploading: 6,
        exceptionList: [],
        dragging: false,
        fileListLength: 0,
        localUidCounter: 0,
        pastedUrls: '',
        pasteUploadMethod: 'save',
        // 失败文件自动重试相关
        autoReUpload: true,
        maxRetryCount: 10, // 最大重试次数
        retryTimer: null, // 自动重试定时器
        retryDelay: 12000, // 重试延迟时间（毫秒）
        // 批量上传并发控制
        uploadQueue: [], // 等待上传的文件队列
        activeUploads: 0, // 当前正在上传的文件数
        maxConcurrentUploads: 6, // 最大并发上传数
        // 取消上传控制
        abortControllers: new Map(), // 存储每个文件的 AbortController
        pasteFocusTarget: null,
    }
},
watch: {
    fileList: {
        handler() {
            if (this.fileList.length > this.fileListLength) {
                this.$nextTick(() => {
                    setTimeout(() => {
                        if (this.$refs.scrollContainer) {
                            // this.$refs.scrollContainer.setScrollTop(this.$refs.scrollContainer.wrapRef.scrollHeight) // 滚动到底部
                            this.$refs.scrollContainer.setScrollTop(0) // 滚动到顶部
                        }
                    }, 100)
                })
            }
            this.fileListLength = this.fileList.length
        },
        deep: true
    },
    useCustomUrl: {
        handler() {
            updateFileListUrls(this.fileList, this.rootUrl)
        },
        immediate: true
    },
    customUrlPrefix: {
        handler() {
            if (this.useCustomUrl === 'true') {
                updateFileListUrls(this.fileList, this.rootUrl)
            }
        },
        immediate: true
    },
    autoReUpload(val) {
        this.$store.commit('setStoreAutoReUpload', val)
    }
},
computed: {
    ...mapGetters([
        'storeAutoReUpload'
    ]),
    defaultCopyFormat() {
        return COPY_FORMATS.find(format => format.value === this.selectedUrlForm) || COPY_FORMATS[0]
    },
    alternativeCopyFormats() {
        return COPY_FORMATS.filter(format => format.value !== this.defaultCopyFormat.value)
    },
    uploadSuccessCount() {
        return this.fileList.filter(item => item.status === 'done' || item.status === 'success').length
    },
    uploadErrorCount() {
        return this.fileList.filter(item => item.status === 'exception').length
    },
    uploadingCount() {
        return this.fileList.filter(item => item.status === 'uploading').length
    },
    waitingCount() {
        return this.uploadQueue.length
    },
    zh() {
        return this.$i18n.locale === 'zh-CN'
    },
    pasteShortcut() {
        const platform = navigator.userAgentData?.platform || navigator.platform || ''
        return /mac|iphone|ipad|ipod/i.test(platform) ? 'Cmd + V' : 'Ctrl + V'
    },
    rootUrl() {
        // 链接前缀，优先级：用户自定义 > urlPrefix > 默认
        return this.useCustomUrl === 'true' ? this.customUrlPrefix : this.urlPrefix || `${window.location.protocol}//${window.location.host}/file/`
    }
},
mounted() {
    document.addEventListener('paste', this.handlePaste)
    document.addEventListener('keydown', this.handlePasteShortcut)
    this.autoReUpload = this.storeAutoReUpload
},
beforeUnmount() {
    clearTimeout(this.retryTimer)
    document.removeEventListener('paste', this.handlePaste)
    document.removeEventListener('keydown', this.handlePasteShortcut)
    for (const file of this.fileList) file.mergeTask?.close()
    // 清理状态
    this.uploadQueue = []
    this.fileList = []
    this.activeUploads = 0
},
methods: {
    createLocalUid() {
        this.localUidCounter += 1
        return `local-${Date.now()}-${this.localUidCounter}`
    },
    applyUploadPath(file, relativePath = file.name) {
        const normalizedRelativePath = String(relativePath || file.name).replace(/\\/g, '/').replace(/^\/+/, '')
        file.uploadRelativePath = normalizedRelativePath
        file.uploadFolder = joinUploadFolder(this.uploadFolder, getRelativeDirectory(normalizedRelativePath))
        return file
    },
    copyUploadPath(sourceFile, targetFile) {
        targetFile.uploadRelativePath = sourceFile.uploadRelativePath || sourceFile.name
        targetFile.uploadFolder = sourceFile.uploadFolder ?? this.uploadFolder
        return targetFile
    },
    getFileUploadFolder(file) {
        const fileItem = this.fileList.find(item => item.uid === file.file.uid)
        return fileItem?.uploadFolder ?? file.file.uploadFolder ?? this.uploadFolder
    },
    createUploadRequest(file) {
        return {
            file,
            onProgress: (evt) => this.handleProgress(evt),
            onSuccess: (response, uploadedFile) => this.handleSuccess(response, uploadedFile),
            onError: (error, uploadedFile) => this.handleError(error, uploadedFile)
        }
    },
    async uploadLocalEntries(entries) {
        await Promise.allSettled(entries.map(async ({ file, relativePath }) => {
            file.uid = this.createLocalUid()
            this.applyUploadPath(file, relativePath)
            const processedFile = await this.beforeUpload(file)
            if (processedFile instanceof File) {
                this.uploadFile(this.createUploadRequest(processedFile))
            }
        }))
    },
    openFolderPicker() {
        this.$refs.folderInput?.click()
    },
    async handleFolderSelection(event) {
        const entries = filesToUploadEntries(event.target.files)
        event.target.value = ''
        await this.uploadLocalEntries(entries)
    },
    async handleDrop(event) {
        const dataTransfer = event.dataTransfer
        if (!dataTransfer) return

        const entries = dataTransfer.items?.length
            ? await collectFilesFromDataTransferItems(dataTransfer.items)
            : filesToUploadEntries(dataTransfer.files)

        if (entries.length) await this.uploadLocalEntries(entries)
    },
    // 文件名中间截断，保留前缀和扩展名
    truncateFilename(filename, maxLength = 20) {
        if (!filename || filename.length <= maxLength) {
            return filename
        }
        const lastDotIndex = filename.lastIndexOf('.')
        let name, ext
        if (lastDotIndex > 0) {
            name = filename.substring(0, lastDotIndex)
            ext = filename.substring(lastDotIndex)
        } else {
            name = filename
            ext = ''
        }
        // 保留扩展名和部分前后缀
        const keepEnd = ext.length + 4 // 扩展名 + 4个字符
        const keepStart = maxLength - keepEnd - 3 // 3个字符留给...
        if (keepStart <= 0) {
            return filename.substring(0, maxLength - 3) + '...'
        }
        return name.substring(0, keepStart) + '...' + name.slice(-4) + ext
    },
    uploadFile(file) {
        // 如果fileList中不存在该文件，说明已被删除，直接返回
        const fileItem = this.fileList.find(item => item.uid === file.file.uid)
        if (!fileItem) return
        
        // 并发控制：如果当前上传数已达上限，加入队列等待
        if (this.activeUploads >= this.maxConcurrentUploads) {
            this.uploadQueue.push(file)
            fileItem.status = 'waiting'
            return
        }
        
        // 开始上传，增加计数
        this.activeUploads++
        fileItem.status = 'uploading'
        const uploadChannel = fileItem.uploadChannel || this.uploadChannel

        // 如果上传渠道为外链，直接使用外链上传
        if (uploadChannel === 'external') {
            this.uploadSingleFile(file)
            return
        }

        const limits = this.$store?.getters?.userConfig?.uploadLimits
        const exceedsSiteLimit = file.file.size > limits?.maxFileSize
        const exceedsWebdavLimit = uploadChannel === 'webdav' && file.file.size > limits?.singleFileSize
        if (exceedsSiteLimit || exceedsWebdavLimit) {
            fileItem.status = 'exception'
            fileItem.skipAutoRetry = true
            const key = exceedsSiteLimit ? 'uploadForm.siteSizeLimit' : 'uploadForm.webdavSizeLimit'
            notifyUpload(fileItem, this.$message, 'error', this.$t(key, {
                name: this.truncateFilename(file.file.name),
                size: exceedsSiteLimit ? limits.maxFileSize / 1_000_000 : limits.singleFileSize / 1024 / 1024
            }))
            this.onUploadComplete()
            return
        }
        const channelLimit = (uploadChannel === 'discord' ? 9 : 20) * 1024 * 1024
        const threshold = Math.min(channelLimit, limits?.singleFileSize ?? Infinity)
        // HF 在 20 MiB 时就要初始化，由服务端决定使用 Dataset 直传还是 S3 分块。
        if (file.file.size > threshold || (uploadChannel === 'huggingface' && file.file.size >= channelLimit)) {
            this.uploadFileInChunks(file)
        } else {
            this.uploadSingleFile(file)
        }
    },
    // 处理上传队列中的下一个文件
    processUploadQueue() {
        // 如果队列为空或已达并发上限，不处理
        if (this.uploadQueue.length === 0 || this.activeUploads >= this.maxConcurrentUploads) {
            return
        }
        
        // 从队列中取出下一个文件并上传
        const nextFile = this.uploadQueue.shift()
        if (nextFile && this.fileList.find(item => item.uid === nextFile.file.uid)) {
            this.uploadFile(nextFile)
        } else {
            // 如果文件已被删除，继续处理下一个
            this.processUploadQueue()
        }
    },
    // 上传完成后的清理工作（成功或失败都调用）
    onUploadComplete() {
        this.activeUploads = Math.max(0, this.activeUploads - 1)
        
        // 处理队列中的下一个文件
        this.processUploadQueue()
        
        // 更新上传状态
        if (this.activeUploads === 0 && this.uploadQueue.length === 0) {
            this.uploading = false
        }
    },
    // 普通上传和 Dataset 回退共用请求，队列和取消状态由调用方管理
    sendSingleFile(file, { uploadChannel, channelName, serverCompress, uploadFolder, autoRetry, signal, sha256 }) {
        const uploadNameType = uploadChannel === 'external' ? 'default' : this.uploadNameType
        const formData = new FormData()
        formData.append('file', file.file)
        if (uploadChannel === 'external') {
            formData.append('url', file.file.url)
        }

        if (sha256) formData.append('sha256', sha256)

        return axios({
            url: '/upload' +
                '?serverCompress=' + serverCompress +
                '&uploadChannel=' + uploadChannel +
                (channelName ? '&channelName=' + encodeURIComponent(channelName) : '') +
                '&uploadNameType=' + uploadNameType +
                '&autoRetry=' + autoRetry +
                '&uploadFolder=' + encodeURIComponent(uploadFolder) +
                expireQuery(this.expire),
            method: 'post',
            data: formData,
            withAuthCode: true,
            signal,
            onUploadProgress: (progressEvent) => {
                const percentCompleted = Math.round((progressEvent.loaded / progressEvent.total) * 100)
                file.onProgress({ percent: percentCompleted, file: file.file })
            }
        })
    },
    async uploadSingleFile(file) {
        const fileItem = this.fileList.find(item => item.uid === file.file.uid)
        if (!fileItem) return

        const uploadChannel = fileItem.uploadChannel || this.uploadChannel
        const abortController = new AbortController()
        this.abortControllers.set(file.file.uid, abortController)
        const options = {
            uploadChannel,
            channelName: this.channelName,
            serverCompress: fileItem.serverCompress,
            uploadFolder: this.getFileUploadFolder(file),
            autoRetry: this.autoRetry && uploadChannel !== 'external',
            signal: abortController.signal
        }
        if (uploadChannel === 'huggingface') {
            try {
                options.sha256 = await computeSha256(file.file)
            } catch (err) {
                console.warn('Failed to compute SHA256, using server fallback:', err)
            }
        }

        return this.sendSingleFile(file, options).then(res => {
            file.onSuccess(res, file.file)
        }).catch(err => {
            // 如果是取消操作，不加入异常列表
            if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
                console.log('上传已取消:', file.file.name)
                return
            }
            if (err.response && err.response.status !== 401) {
                this.exceptionList.push(file)
                file.onError(err, file.file)
            } else if (!err.response) {
                // 网络错误（如 ERR_HTTP2_PROTOCOL_ERROR），也加入异常列表
                this.exceptionList.push(file)
                file.onError(err, file.file)
            }
        }).finally(() => {
            // 清理 AbortController
            this.abortControllers.delete(file.file.uid)
            // 调用并发控制的完成回调
            this.onUploadComplete()
        })
    },
    // 分块上传
    async uploadFileInChunks(file) {
        const fileItem = this.fileList.find(item => item.uid === file.file.uid)
        if (!fileItem) return // 文件已被删除
        
        const uploadChannel = fileItem.uploadChannel || this.uploadChannel
        
        // 创建 AbortController 用于取消上传
        const abortController = new AbortController()
        this.abortControllers.set(file.file.uid, abortController)
        
        const defaultChunkSize = (uploadChannel === 'discord' ? 9 : 16) * 1024 * 1024
        const limits = this.$store?.getters?.userConfig?.uploadLimits
        const CHUNK_SIZE = Math.min(defaultChunkSize, limits?.chunkSize ?? Infinity)

        const fileSize = file.file.size
        const fileType = file.file.type || 'application/octet-stream'
        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE)
        
        const needServerCompress = fileItem.serverCompress
        const autoRetry = this.autoRetry && uploadChannel !== 'external'
        const uploadNameType = uploadChannel === 'external' ? 'default' : this.uploadNameType
        const targetUploadFolder = this.getFileUploadFolder(file)

        try {
            // 第一步：初始化分块上传，获取uploadId
            const initFormData = new FormData()
            initFormData.append('originalFileName', file.file.name)
            initFormData.append('originalFileType', fileType)
            initFormData.append('totalChunks', totalChunks.toString())

            const initResponse = await axios({
                url: '/upload' + 
                    '?serverCompress=' + needServerCompress + 
                    '&uploadChannel=' + uploadChannel + 
                    (this.channelName ? '&channelName=' + encodeURIComponent(this.channelName) : '') +
                    '&uploadNameType=' + uploadNameType + 
                    '&autoRetry=' + autoRetry + 
                    '&uploadFolder=' + encodeURIComponent(targetUploadFolder) +
                    expireQuery(this.expire) +
                    '&initChunked=true',
                method: 'post',
                data: initFormData,
                signal: abortController.signal,
                withAuthCode: true
            })

            if (!initResponse.data.success) {
                throw new Error(this.$t('uploadForm.chunkInitFailed') + ': ' + initResponse.data.message)
            }

            if (initResponse.data.storageType === 'dataset') {
                await this.uploadToHuggingFaceDirect(file, initResponse.data.channelName, abortController, needServerCompress)
                return
            }
            const uploadId = initResponse.data.uploadId
            console.log('分块上传初始化成功，uploadId:', uploadId)

            // 记录 totalChunks 和 uploadId 到文件项，用于后续清理
            fileItem.totalChunks = totalChunks
            fileItem.uploadId = uploadId

            // 第二步：并发上传所有分块
            const maxConcurrency = 3 // 最大并发数
            const chunkProgress = new Array(totalChunks).fill(0)
            let nextChunkIndex = 0
            let hasError = false
            let errorMsg = ''
            let uploadError = null
            let isCancelled = false // 标记是否被取消

            const uploadChunk = async (chunkIndex) => {
                if (hasError || isCancelled) return

                const start = chunkIndex * CHUNK_SIZE
                const end = Math.min(start + CHUNK_SIZE, fileSize)
                const chunk = file.file.slice(start, end)
                
                const formData = new FormData()
                formData.append('file', chunk, `${file.file.name}.part${chunkIndex.toString().padStart(3, '0')}`)
                formData.append('chunkIndex', chunkIndex.toString())
                formData.append('totalChunks', totalChunks.toString())
                formData.append('uploadId', uploadId)
                formData.append('originalFileName', file.file.name)
                formData.append('originalFileType', fileType)

                let retryCount = 0
                const maxRetries = 3

                while (retryCount < maxRetries) {
                    if (hasError || isCancelled) return
                    try {
                        await axios({
                            url: '/upload' + 
                                '?serverCompress=' + needServerCompress + 
                                '&uploadChannel=' + uploadChannel + 
                                (this.channelName ? '&channelName=' + encodeURIComponent(this.channelName) : '') +
                                '&uploadNameType=' + uploadNameType + 
                                '&autoRetry=' + autoRetry + 
                                '&uploadFolder=' + encodeURIComponent(targetUploadFolder) +
                                '&chunked=true',
                            method: 'post',
                            data: formData,
                            withAuthCode: true,
                            signal: abortController.signal, // 添加取消信号
                            onUploadProgress: (progressEvent) => {
                                if (hasError || isCancelled) return
                                const percent = Math.round((progressEvent.loaded / progressEvent.total) * 100)
                                chunkProgress[chunkIndex] = percent
                                const totalPercent = Math.round(chunkProgress.reduce((a, b) => a + b, 0) / totalChunks)
                                file.onProgress({ percent: totalPercent, file: file.file })
                            }
                        })
                        return // Success
                    } catch (err) {
                        if (isUploadFormatError(err)) {
                            hasError = true
                            throw err
                        }
                        // 如果是取消操作，直接返回
                        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
                            isCancelled = true
                            console.log('分块上传已取消:', file.file.name)
                            return
                        }
                        retryCount++
                        console.warn(`分块 ${chunkIndex + 1}/${totalChunks} 上传失败 (重试 ${retryCount}/${maxRetries}):`, err)
                        if (retryCount >= maxRetries) {
                            hasError = true
                            errorMsg = `分块 ${chunkIndex + 1}/${totalChunks} 上传失败: ${err.message}`
                            throw new Error(errorMsg)
                        }
                        // 等待后重试
                        await new Promise(resolve => setTimeout(resolve, 2000 * retryCount))
                    }
                }
            }

            // 创建并发池
            const pool = []
            for (let i = 0; i < maxConcurrency; i++) {
                pool.push((async () => {
                    while (nextChunkIndex < totalChunks && !hasError && !isCancelled) {
                        const currentIndex = nextChunkIndex++
                        try {
                            await uploadChunk(currentIndex)
                        } catch (e) {
                            if (!isCancelled) {
                                hasError = true
                                errorMsg = e.message
                                if (isUploadFormatError(e) || !uploadError) uploadError = e
                            }
                            break
                        }
                    }
                })())
            }

            await Promise.all(pool)

            // 如果被取消，直接返回
            if (isCancelled) {
                console.log('分块上传已取消，跳过合并步骤')
                return
            }

            if (hasError) {
                throw uploadError || new Error(errorMsg || this.$t('uploadForm.uploadError'))
            }

            // 合并结果由上传成功或失败的回调显示。
            if (this.fileList.includes(fileItem) && !abortController.signal.aborted) {
                const label = this.$t('uploadForm.chunkMerging', { name: this.truncateFilename(file.file.name) })
                fileItem.mergeTask = startTask(this.$message, label, abortController.signal)
            }
            const mergeFormData = new FormData()
            mergeFormData.append('uploadId', uploadId)
            mergeFormData.append('totalChunks', totalChunks.toString())
            mergeFormData.append('originalFileName', file.file.name)
            mergeFormData.append('originalFileType', fileType)

            const response = await axios({
                url: '/upload' + 
                    '?serverCompress=' + needServerCompress + 
                    '&uploadChannel=' + uploadChannel + 
                    (this.channelName ? '&channelName=' + encodeURIComponent(this.channelName) : '') +
                    '&uploadNameType=' + uploadNameType + 
                    '&autoRetry=' + autoRetry + 
                    '&uploadFolder=' + encodeURIComponent(targetUploadFolder) +
                    expireQuery(this.expire) +
                    '&chunked=true&merge=true',
                method: 'post',
                data: mergeFormData,
                signal: abortController.signal,
                withAuthCode: true
            })
            file.onSuccess(response, file.file)
        } catch (err) {
            // 如果是取消操作，不加入异常列表
            if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
                console.log('分块上传已取消:', file.file.name)
                return
            }
            
            console.error('分块上传失败:', err)
            
            // 如果有uploadId，清理相关资源
            const fileItem = this.fileList.find(item => item.uid === file.file.uid)
            if (fileItem && fileItem.uploadId) {
                this.cleanupUploadResources(fileItem.uploadId, fileItem.totalChunks)
                    .then(() => {
                        console.log(`已清理分块上传失败的资源: ${fileItem.uploadId}`)
                    })
                    .catch(cleanupError => {
                        console.warn('清理分块上传失败资源时出错:', cleanupError)
                    })
            }
            
            if (err.response && err.response.status !== 401) {
                this.exceptionList.push(file)
                file.onError(err, file.file)
            } else if (!err.response) {
                // 网络错误，也加入异常列表
                this.exceptionList.push(file)
                file.onError(err, file.file)
            }
        } finally {
            this.abortControllers.delete(file.file.uid)
            fileItem.mergeTask?.close()
            delete fileItem.mergeTask
            this.onUploadComplete()
        }
    },
    handlePreviewError(file) {
        const fallback = getPreviewFallback(file.url, require('@/assets/404.png'))
        if (fallback) file.url = fallback
    },
    handleRemove(file) {
        // 如果文件正在上传，取消上传
        if (this.abortControllers.has(file.uid)) {
            this.abortControllers.get(file.uid).abort()
            this.abortControllers.delete(file.uid)
        }
        // 从上传队列中移除（如果在等待中）
        this.uploadQueue = this.uploadQueue.filter(item => item.file.uid !== file.uid)
        // 从文件列表中移除
        this.fileList = this.fileList.filter(item => item.uid !== file.uid)
        this.$message({
            type: 'info',
            message: this.$t('uploadForm.deleted', { name: this.truncateFilename(file.name) })
        })
    },

    // 清理上传资源
    async cleanupUploadResources(uploadId, totalChunks = 0) {
        try {
            await axios({
                url: `/upload?cleanup=true&uploadId=${uploadId}&totalChunks=${totalChunks}`,
                method: 'get',
                withAuthCode: true,
                timeout: 5000
            })
            console.log(`清理上传资源成功: ${uploadId}`)
        } catch (error) {
            console.warn('清理上传资源失败:', error)
        }
    },
    handleSuccess(response, file) {
        const fileItem = this.fileList.find(item => item.uid === file.uid)
        if (!fileItem) return // 文件已被删除
        
        try {     
            // 对上传渠道为外链的，不修改链接
            const uploadChannel = fileItem.uploadChannel || this.uploadChannel
            if (uploadChannel !== 'external') {
                const result = Array.isArray(response.data) ? response.data[0] : response.data
                const srcID = result.src.replace('/file/', '')
                fileItem.url = `${window.location.protocol}//${window.location.host}/file/` + srcID
                const urls = buildFileUrls(srcID, file.name, this.rootUrl)
                Object.assign(fileItem, urls)
                fileItem.srcID = srcID
            }
            fileItem.progreess = 100
            fileItem.status = 'success'
            
            // Save to history
            this.saveToHistory(fileItem)

            notifyUpload(fileItem, this.$message, 'success', this.$t('uploadForm.uploadSuccess', { name: this.truncateFilename(file.name) }))
            setTimeout(() => {
                const item = this.fileList.find(item => item.uid === file.uid)
                if (item) item.status = 'done'
            }, 1000)
        } catch (error) {
            notifyUpload(fileItem, this.$message, 'error', this.$t('uploadForm.uploadFailed', { name: this.truncateFilename(file.name) }))
            fileItem.status = 'exception'
        }
        // 注意：并发控制的 onUploadComplete 已在各上传方法的 finally 中调用
    },
    saveToHistory(fileItem) {
        try {
            const history = JSON.parse(localStorage.getItem('uploadHistory') || '[]')
            const newRecord = {
                name: fileItem.name,
                url: fileItem.finalURL,
                time: Date.now(),
                type: fileItem.type || resolveFileType(fileItem.name)
            }
            history.push(newRecord)
            localStorage.setItem('uploadHistory', JSON.stringify(history))
        } catch (e) {
            console.error('Failed to save history', e)
        }
    },
    handleError(err, file) {
        const fileItem = this.fileList.find(item => item.uid === file.uid)
        if (!fileItem) return // 文件已被删除
        
        const name = this.truncateFilename(file.name)
        const data = err.response?.data
        const reason = databaseErrorMessage(data?.code)
        const formatBlocked = isUploadFormatError(err)
        let message
        if (reason) {
            const saved = data.operation === 'DATABASE_LABEL' && data.code !== 'DATABASE_LABEL'
            message = this.$t(saved ? 'uploadForm.labelError' : 'uploadForm.databaseError', { name, reason })
        } else if (data?.code === 'FILE_CHANGED') {
            message = this.$t('uploadForm.fileChanged', { name })
        } else if (err.response?.status === 413) {
            message = this.$t('uploadForm.fileTooLarge', { name })
        } else if (err.response?.status === 429) {
            message = requestErrorMessage(err)
        } else {
            message = this.$t(formatBlocked ? 'uploadForm.formatNotAllowed' : 'uploadForm.uploadFailed', { name })
        }
        notifyUpload(fileItem, this.$message, 'error', message)
        fileItem.status = 'exception'
        // 同批其他文件也可能触发重试定时器，队列执行时仍需检查此标记。
        fileItem.skipAutoRetry = formatBlocked || data?.retryable === false || [413, 429].includes(err.response?.status)
        if (this.autoReUpload && !fileItem.skipAutoRetry) {
            this.scheduleAutoRetry();
        }
        // 注意：并发控制的 onUploadComplete 已在各上传方法的 finally 中调用
    },
    handleCopy(file) {
        const status = this.fileList.find(item => item.uid === file.uid).status
        if (status !== 'done' && status !== 'success') {
            this.$message({ type: 'warning', message: this.$t('uploadForm.fileNotUploaded') })
            return
        }
        return this.copyText(getUrlByFormat(file, this.selectedUrlForm), 'uploadForm.copySuccess')
    },
    beforeUpload(file) {
        file = ensureFileType(file)
        const originalSize = file.size
        return new Promise(async (resolve, reject) => {
            let processedFile = file
            let convertedToWebp = false
            const preserveAnimation = await isAnimatedImage(file)
            
            // WebP 转换：在压缩之前进行
            // 条件：1.开启WebP转换 2.文件类型为图片 3.不是WebP/GIF/SVG格式
            const canConvertToWebp = !preserveAnimation && this.convertToWebp &&
                getFileTypeCategory(file.type) === 'image' &&
                !file.type.includes('webp') && 
                !file.type.includes('gif') && 
                !file.type.includes('svg')
            
            if (canConvertToWebp) {
                try {
                    const convertedFile = await this.convertImageToWebp(file)
                    if (convertedFile) {
                        processedFile = convertedFile
                        convertedToWebp = normalizeMimeType(convertedFile.type) === 'image/webp'
                        console.log(`WebP转换成功: ${file.name} -> ${convertedFile.name}, 大小: ${(file.size/1024).toFixed(1)}KB -> ${(convertedFile.size/1024).toFixed(1)}KB`)
                    }
                } catch (err) {
                    console.warn('WebP转换失败，使用原文件:', err)
                    // 转换失败，继续使用原文件
                }
            }
            
            // 动图保留原文件；静态图片超过阈值时按设置压缩。
            const needCustomCompress = !preserveAnimation && getFileTypeCategory(processedFile.type) === 'image' && this.customerCompress && processedFile.size / 1024 / 1024 > this.compressBar
            const isLtLim = processedFile.size / 1024 / 1024 <= 1024 || this.uploadChannel !== 'telegram'

            const pushFileToQueue = (file, serverCompress) => {
                const fileUrl = URL.createObjectURL(file)
                this.fileList.push({
                    uid: file.uid,
                    name: file.uploadRelativePath || file.name,
                    type: file.type,
                    size: file.size,
                    originalSize,
                    convertedToWebp: convertedToWebp && normalizeMimeType(file.type) === 'image/webp',
                    url: fileUrl,
                    finalURL: '',
                    mdURL: '',
                    htmlURL: '',
                    ubbURL: '',
                    srcID: '',
                    status: 'uploading',
                    progreess: 0,
                    serverCompress: serverCompress,
                    uploadFolder: file.uploadFolder ?? this.uploadFolder,
                    retryCount: 0,
                })
                resolve(file)
            }

            if (needCustomCompress) {
                //尝试压缩图片
                imageConversion.compressAccurately(processedFile, 1024 * this.compressQuality).then((res) => {
                    //如果压缩后大于1024MB，且上传渠道为telegram，则不上传
                    if (res.size / 1024 / 1024 > 1024 && this.uploadChannel === 'telegram') {
                        this.$message.error(this.$t('uploadForm.compressedFileTooLarge', { name: processedFile.name }))
                        reject(this.$t('uploadForm.fileSizeTooLarge'))
                    }
                    this.uploading = true
                    //将res包装成新的file
                    const newFile = new File([res], processedFile.name, { type: res.type })
                    newFile.uid = file.uid
                    this.copyUploadPath(processedFile, newFile)

                    //开启服务端压缩条件：1.开启服务端压缩 2.文件大小小于10MB 3.上传渠道为Telegram
                    const needServerCompress = !preserveAnimation && this.serverCompress && newFile.size / 1024 / 1024 < 10 && this.uploadChannel === 'telegram'

                    pushFileToQueue(newFile, needServerCompress)
                }).catch((err) => {
                    this.$message.error(this.$t('uploadForm.compressFailedCannotUpload', { name: processedFile.name }))
                    reject(err)
                })
            } else if (isLtLim) {
                this.uploading = true
                
                // 开启服务端压缩条件：1.上传渠道为Telegram 2.开启服务端压缩 3.如果为图片，则文件大小小于10MB，否则不限制大小
                const needServerCompress = !preserveAnimation && this.uploadChannel === 'telegram' && this.serverCompress && (getFileTypeCategory(processedFile.type) === 'image' ? processedFile.size / 1024 / 1024 < 10 : true)
                pushFileToQueue(processedFile, needServerCompress)
            } else {
                this.$message.error(this.$t('uploadForm.fileTooLarge', { name: processedFile.name }))
                reject(this.$t('uploadForm.fileSizeTooLarge'))
            }
        })
    },
    handleProgress(event) {
        const fileItem = this.fileList.find(item => item.uid === event.file.uid)
        if (fileItem) {
            fileItem.progreess = event.percent
        }
    },
    copyAll(format = this.selectedUrlForm) {
        const urls = this.fileList
            .filter(item => item.status === 'done' || item.status === 'success')
            .map(item => getUrlByFormat(item, format))
            .join('\n')
        return this.copyText(urls, 'uploadForm.copyAllSuccess')
    },
    async copyText(value, successKey) {
        try {
            await navigator.clipboard.writeText(value)
            this.$message({ type: 'success', message: this.$t(successKey) })
        } catch (error) {
            console.error('Could not copy uploaded links', error)
            this.$message({ type: 'error', message: this.$t('uploadForm.copyFailed') })
        }
    },
    clearFileList() {
        if (this.fileList.length > 0) {
            // 取消所有正在上传的文件
            this.abortControllers.forEach((controller, uid) => {
                controller.abort()
            })
            this.abortControllers.clear()
            // 清空上传队列
            this.uploadQueue = []
            // 清空文件列表
            this.fileList = []
            this.$message({
                type: 'success',
                message: this.$t('uploadForm.fileListCleared')
            })
        } else {
            this.$message({
                type: 'info',
                message: this.$t('uploadForm.fileListEmpty')
            })
        }
    },
    clearSuccessList() {
        if (this.uploadSuccessCount > 0) {
            this.fileList = this.fileList.filter(item => item.status !== 'done' && item.status !== 'success')
            this.$message({
                type: 'success',
                message: this.$t('uploadForm.successFilesCleared')
            })
        } else {
            this.$message({
                type: 'info',
                message: this.$t('uploadForm.successFilesEmpty')
            })
        }
    },
    isEditablePasteTarget(target) {
        const element = target?.nodeType === Node.TEXT_NODE ? target.parentElement : target
        if (!element) return false

        const tagName = element.tagName
        return tagName === 'INPUT'
            || tagName === 'TEXTAREA'
            || element.isContentEditable
            || Boolean(element.closest?.('[contenteditable="true"]'))
    },
    handlePasteShortcut(event) {
        const isPasteShortcut = (event.ctrlKey || event.metaKey)
            && !event.altKey
            && String(event.key).toLowerCase() === 'v'
        if (!isPasteShortcut || this.isEditablePasteTarget(event.target)) return

        const receiver = this.$refs.clipboardPasteReceiver
        if (!receiver) return

        this.pasteFocusTarget = document.activeElement
        receiver.value = ''
        try {
            receiver.focus({ preventScroll: true })
        } catch {
            receiver.focus()
        }
    },
    releasePasteReceiver(target) {
        const receiver = this.$refs.clipboardPasteReceiver
        if (!receiver || target !== receiver) return

        receiver.value = ''
        const focusTarget = this.pasteFocusTarget
        this.pasteFocusTarget = null
        setTimeout(() => {
            if (focusTarget?.isConnected && typeof focusTarget.focus === 'function') {
                try {
                    focusTarget.focus({ preventScroll: true })
                } catch {
                    focusTarget.focus()
                }
            } else {
                receiver.blur()
            }
            if (document.activeElement === receiver) receiver.blur()
        }, 0)
    },
    async handlePaste(event) {
        // 当粘贴位置是文本框时，不执行该操作
        const isPasteReceiver = event.target === this.$refs.clipboardPasteReceiver
        if (!isPasteReceiver && this.isEditablePasteTarget(event.target)) {
            return
        }
        const clipboardData = event.clipboardData
        if (!clipboardData) {
            this.releasePasteReceiver(event.target)
            return
        }

        const items = Array.from(clipboardData.items || [])
        const fileItems = items.filter(item => item.kind === 'file')
        const stringItems = items.filter(item => item.kind === 'string')
        const fileEntries = filesToUploadEntries(clipboardData.files || [])

        if (isPasteReceiver) event.preventDefault()
        this.releasePasteReceiver(event.target)

        if (fileEntries.length > 0 || fileItems.length > 0) {
            event.preventDefault()
            let entries = []
            if (fileItems.length) {
                try {
                    entries = await collectFilesFromDataTransferItems(fileItems)
                } catch (error) {
                    console.warn('Failed to parse clipboard items, falling back to clipboard files:', error)
                }
            }
            // Safari may expose file items without supporting their entry APIs.
            if (!entries.length) entries = fileEntries
            if (entries.length) await this.uploadLocalEntries(entries)
        }

        if (stringItems.length > 0) this.uploadFromUrl(stringItems)
    },
    handleUploadPasteUrls() {
        // 用于上传在上传文本框中粘贴的外链
        const urls = this.pastedUrls.split('\n');
        // 处理空行和首尾空字符，链接须符合URL规范
        const validUrls = urls.map(url => url.trim()).
            filter(url => url !== '').
            filter(url => /^(https?:\/\/[^\s$.?#].[^\s]*)$/.test(url));

        if (!validUrls.length || validUrls.length !== urls.filter(line => line.trim()).length) {
            this.$message.error(this.zh ? '请检查链接，每行填写一个 HTTP 或 HTTPS 地址。' : 'Enter one valid HTTP or HTTPS URL per line.')
            return
        }

        // 根据粘贴上传方式进行上传
        if (this.pasteUploadMethod === 'save') {
            // 正常上传
            this.uploadFromUrl(validUrls.map(url => {
                return {
                    kind: 'string',
                    getAsString: (callback) => {
                        callback(url);
                    }
                }
            }));
        } else if (this.pasteUploadMethod === 'external') {
            // 仅保存外链，使用 external 渠道上传
            for (let i = 0; i < validUrls.length; i++) {
                const url = validUrls[i];
                const fileName = url.split('/').pop();
                const mdUrl = `![${fileName}](${url})`;
                const htmlUrl = `<img src="${url}" alt="${fileName}" width=100% />`;
                const ubbUrl = `[img]${url}[/img]`;
                // 将 url 作为文件内容，文件名为 URL 的最后一部分
                const file = new File([], url.split('/').pop(), { type: 'text/plain' });
                file.uid = Date.now() + i;
                file.url = url;
                this.fileList.push({
                    uid: file.uid,
                    name: file.name,
                    url: url,
                    finalURL: url,
                    mdURL: mdUrl,
                    htmlURL: htmlUrl,
                    ubbURL: ubbUrl,
                    srcID: url,
                    status: 'uploading',
                    progreess: 0,
                    serverCompress: false,
                    uploadChannel: 'external',
                    retryCount: 0,
                });
                // 上传
                this.uploadFile({ file: file, 
                    onProgress: (evt) => this.handleProgress(evt), 
                    onSuccess: (response, file) => this.handleSuccess(response, file), 
                    onError: (error, file) => this.handleError(error, file) });
            }
        }
    },
    uploadFromUrl(items) {
        for (let i = 0; i < items.length; i++) {
            if (items[i].kind === 'string') {
                items[i].getAsString((text) => {
                    const urlPattern = /^(https?:\/\/[^\s$.?#].[^\s]*)$/;
                    let fileName = '';
                    if (urlPattern.test(text)) {
                        axios.post('/api/fetchRes', { url: text }, {
                            responseType: 'blob',
                            withAuthCode: true
                        }).then(response => {
                            const contentType = response.headers['content-type'];
                            if (response.status == 200) {
                                // 提取文件名
                                const disposition = response.headers['content-disposition'];
                                if (disposition) {
                                    const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                                    const filenameStarRegex = /filename\*\s*=\s*UTF-8''([^;\n]*)/; // 处理 filename*

                                    let matches = filenameRegex.exec(disposition);
                                    if (matches != null && matches[1]) {
                                        fileName = matches[1].replace(/['"]/g, '');
                                        // 尝试解码
                                        try {
                                            fileName = decodeURIComponent(fileName);
                                        } catch (e) {
                                            fileName = '';
                                        }
                                    } 
                                    if (fileName === '') {
                                        matches = filenameStarRegex.exec(disposition); // 尝试匹配 filename*
                                        if (matches != null && matches[1]) {
                                            fileName = decodeURIComponent(matches[1]);
                                        }
                                    }
                                }
                                // 尝试从URL中提取文件名
                                if (fileName === '') {
                                    const url = new URL(text);
                                    fileName = url.pathname.split('/').pop();
                                }
                                // 未提取到文件名，使用默认文件名
                                if (fileName === '') {
                                    // 获取文件后缀
                                    const url = new URL(text);
                                    let extension = getFileExtension(url.pathname);
                                    // 未能从URL提取有效后缀，使用bin作为默认后缀
                                    if (!extension || extension === '' || extension.length > 10) {
                                        extension = 'bin';
                                    }
                                    fileName = 'PastedFile' + Date.now() + i + '.' + extension;
                                }
                                
                                // 读取文件内容
                                const blob = response.data;
                                const file = new File([blob], fileName, { type: blob.type });
                                file.uid = Date.now() + i;
                                // 接收beforeUpload的Promise对象
                                const checkResult = this.beforeUpload(file);
                                if (checkResult instanceof Promise) {
                                    checkResult.then((newFile) => {
                                        if (newFile instanceof File) {
                                            this.uploadFile({ file: newFile, 
                                                onProgress: (evt) => this.handleProgress(evt), 
                                                onSuccess: (response, file) => this.handleSuccess(response, file), 
                                                onError: (error, file) => this.handleError(error, file) });
                                        }
                                    }).catch((err) => {
                                        console.log(err);
                                    });
                                }
                            } else {
                                throw new Error('URL地址请求失败');
                            }
                        })
                        .catch(error => {
                            this.$message({
                                type: 'warning',
                                message: this.$t(error.response?.status === 413
                                    ? 'uploadForm.urlFileTooLarge'
                                    : 'uploadForm.urlRequestFailed')
                            });
                        });
                    }
                });
            }
        }
    },
    retryError() {
        if (this.exceptionList.length > 0) {
            const filesToRetry = [...this.exceptionList]
            this.exceptionList = []
            this.retryFailedFiles(filesToRetry, true)
        } else {
            this.$message({
                type: 'info',
                message: this.$t('uploadForm.noFailedFiles')
            })
        }
    },
    handleAutoRetryChange(val) {
        this.$message({
            type: val ? 'success' : 'info',
            message: val ? this.$t('uploadForm.autoRetryOn') : this.$t('uploadForm.autoRetryOff')
        });
        
        // 如果开启自动重试且有失败文件，立即开始重试
        if (val && this.exceptionList.length > 0) {
            this.scheduleAutoRetry();
        }
    },
    retryFailedFiles(files, isManualRetry = false) {
        files.forEach(file => {
            const fileItem = this.fileList.find(item => item.uid === file.file.uid)
            if (!fileItem) return

            // 手动重试开启一轮新的尝试，不受上一轮自动重试次数限制
            if (isManualRetry) {
                fileItem.retryCount = 0
                fileItem.skipAutoRetry = false
            } else if (fileItem.skipAutoRetry) {
                this.exceptionList.push(file)
                return
            }

            const retryCount = fileItem.retryCount || 0;
            if (isManualRetry || retryCount < this.maxRetryCount) {
                if (!isManualRetry) fileItem.retryCount = retryCount + 1
                fileItem.progreess = 0
                this.uploadFile({ 
                    file: file.file, 
                    onProgress: (evt) => this.handleProgress(evt), 
                    onSuccess: (response, file) => this.handleSuccess(response, file), 
                    onError: (error, file) => this.handleError(error, file) 
                });
            } else {
                // 达到自动重试上限后保留失败请求，供用户手动重试
                fileItem.status = 'exception'
                this.exceptionList.push(file)
                this.$message({
                    type: 'warning',
                    message: this.$t('uploadForm.maxRetryReached', { name: file.name, max: this.maxRetryCount })
                });
            }
        });
    },
    scheduleAutoRetry() {
        if (this.retryTimer) {
            clearTimeout(this.retryTimer);
        }
        
        this.retryTimer = setTimeout(() => {
            if (this.autoReUpload && this.exceptionList.length > 0) {
                const filesToRetry = [...this.exceptionList];
                this.exceptionList = [];
                this.retryFailedFiles(filesToRetry);
            }
        }, this.retryDelay);
    },
    // Dataset 文件直传 LFS，完成后将文件引用提交到选定的渠道。
    async uploadToHuggingFaceDirect(file, channelName, abortController, serverCompress) {
        const targetUploadFolder = this.getFileUploadFolder(file);

        // 1. 计算 SHA256
        file.onProgress({ percent: 5, file: file.file });
        const sha256 = await computeSha256(file.file);

        // 检查是否已取消
        if (abortController.signal.aborted) return;

        // 2. 获取文件样本（前512字节的base64）
        const sampleBytes = new Uint8Array(await file.file.slice(0, 512).arrayBuffer());
        const fileSample = btoa(String.fromCharCode(...sampleBytes));

        // 3. 获取 LFS 上传 URL
        file.onProgress({ percent: 10, file: file.file });
        const uploadInfoRes = await axios({
            url: '/upload/huggingface/getUploadUrl' + expireQuery(this.expire, '?'),
            method: 'post',
            data: {
                fileSize: file.file.size,
                fileName: file.file.name,
                fileType: file.file.type,
                sha256,
                fileSample,
                channelName,
                uploadNameType: this.uploadNameType,
                uploadFolder: targetUploadFolder
            },
            withAuthCode: true,
            signal: abortController.signal
        });

        if (!uploadInfoRes.data.success) {
            throw new Error(uploadInfoRes.data.error || 'Failed to get upload URL');
        }

        const uploadInfo = uploadInfoRes.data;

        if (abortController.signal.aborted) return;
        if (uploadInfo.needsLfs === false) {
            const response = await this.sendSingleFile(file, {
                uploadChannel: 'huggingface',
                channelName: uploadInfo.channelName,
                serverCompress,
                uploadFolder: targetUploadFolder,
                autoRetry: false,
                signal: abortController.signal,
                sha256
            });
            file.onSuccess(response, file.file);
            return;
        }

        if (uploadInfo.alreadyExists) {
            file.onProgress({ percent: 90, file: file.file });
        } else if (uploadInfo.needsLfs && uploadInfo.uploadAction) {
            // 4. 上传到 LFS
            const { href, header } = uploadInfo.uploadAction;

            if (header?.chunk_size) {
                // 分片上传
                await this.uploadToHuggingFaceMultipart(file, uploadInfo, abortController);
            } else {
                // 基本上传
                const uploadRes = await fetch(href, {
                    method: 'PUT',
                    headers: header || {},
                    body: file.file,
                    signal: abortController.signal
                });

                if (!uploadRes.ok) {
                    const error = await uploadRes.text();
                    throw new Error(`S3 upload failed: ${uploadRes.status} - ${error}`);
                }
            }
        } else {
            throw new Error('Missing Hugging Face upload action');
        }

        // 检查是否已取消
        if (abortController.signal.aborted) return;

        // 5. 提交文件引用
        file.onProgress({ percent: 95, file: file.file });
        const commitRes = await axios({
            url: '/upload/huggingface/commitUpload' + expireQuery(this.expire, '?'),
            method: 'post',
            data: {
                fullId: uploadInfo.fullId,
                filePath: uploadInfo.filePath,
                sha256,
                fileSize: file.file.size,
                fileName: file.file.name,
                fileType: file.file.type,
                channelName: uploadInfo.channelName
            },
            withAuthCode: true,
            signal: abortController.signal
        });

        if (!commitRes.data.success) {
            throw new Error(commitRes.data.error || 'Failed to commit file');
        }

        file.onSuccess(commitRes, file.file);
    },
    // Dataset 文件分片直传
    async uploadToHuggingFaceMultipart(file, uploadInfo, abortController) {
        const { uploadAction } = uploadInfo;
        const { href: completionUrl, header } = uploadAction;
        const chunkSize = parseInt(header.chunk_size);

        // 获取所有分片的上传 URL
        const parts = Object.keys(header).filter(key => /^[0-9]+$/.test(key));
        console.log(`Multipart upload: ${parts.length} parts, chunk size: ${chunkSize}`);

        const completeParts = [];
        const totalParts = parts.length;

        for (const part of parts) {
            // 检查是否已取消
            if (abortController && abortController.signal.aborted) {
                console.log('HuggingFace 分片上传已取消');
                throw new DOMException('Upload cancelled', 'AbortError');
            }

            const index = parseInt(part) - 1;
            const start = index * chunkSize;
            const end = Math.min(start + chunkSize, file.file.size);
            const chunk = file.file.slice(start, end);

            console.log(`Uploading part ${part}/${totalParts}`);
            const response = await fetch(header[part], {
                method: 'PUT',
                body: chunk,
                signal: abortController ? abortController.signal : undefined
            });

            if (!response.ok) {
                throw new Error(`Failed to upload part ${part}: ${response.status}`);
            }

            const etag = response.headers.get('ETag');
            if (!etag) {
                throw new Error(`No ETag for part ${part}`);
            }

            completeParts.push({ partNumber: parseInt(part), etag });

            // 更新进度（10% - 90%）
            const progress = 10 + Math.round((parseInt(part) / totalParts) * 80);
            file.onProgress({ percent: progress, file: file.file });
        }

        // 检查是否已取消
        if (abortController && abortController.signal.aborted) {
            console.log('HuggingFace 分片上传已取消');
            throw new DOMException('Upload cancelled', 'AbortError');
        }

        // 完成分片上传
        console.log('Completing multipart upload...');
        const completeResponse = await fetch(completionUrl, {
            method: 'POST',
            headers: {
                'Accept': 'application/vnd.git-lfs+json',
                'Content-Type': 'application/vnd.git-lfs+json'
            },
            body: JSON.stringify({
                oid: uploadInfo.oid,
                parts: completeParts
            }),
            signal: abortController ? abortController.signal : undefined
        });

        if (!completeResponse.ok) {
            const error = await completeResponse.text();
            throw new Error(`Multipart complete failed: ${completeResponse.status} - ${error}`);
        }

        console.log('Multipart upload complete');
    },
    // 将图片转换为 WebP 格式
    async convertImageToWebp(file) {
        return new Promise((resolve, reject) => {
            // 不支持转换的格式直接返回 null
            if (file.type.includes('gif') || file.type.includes('svg') || file.type.includes('webp')) {
                resolve(null)
                return
            }
            
            const img = new Image()
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            
            img.onload = () => {
                canvas.width = img.width
                canvas.height = img.height
                ctx.drawImage(img, 0, 0)
                
                canvas.toBlob((blob) => {
                    if (blob) {
                        // 修改文件名：将原扩展名替换为 .webp
                        const originalName = file.name
                        const lastDotIndex = originalName.lastIndexOf('.')
                        const newName = lastDotIndex > 0 
                            ? originalName.substring(0, lastDotIndex) + '.webp'
                            : originalName + '.webp'
                        
                        const webpFile = new File([blob], newName, { type: 'image/webp' })
                        webpFile.uid = file.uid
                        this.copyUploadPath(file, webpFile)
                        resolve(webpFile)
                    } else {
                        reject(new Error('WebP 转换失败'))
                    }
                    
                    // 清理
                    URL.revokeObjectURL(img.src)
                }, 'image/webp', 0.92) // 0.92 质量参数，平衡质量和大小
            }
            
            img.onerror = () => {
                URL.revokeObjectURL(img.src)
                reject(new Error(this.$t('uploadForm.imageLoadFailed')))
            }
            
            img.src = URL.createObjectURL(file)
        })
    },
}
}
</script>

<style scoped>
.upload-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(340px, 32%);
    gap: 24px;
}
.clipboard-paste-receiver {
    position: fixed;
    inset: 0 auto auto -9999px;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
}
.folder-input { display: none; }
.upload-panel, .results {
    min-width: 0;
    padding: 14px 24px 24px;
    border-radius: var(--sj-radius);
    background: var(--sj-surface);
    border: 1px solid var(--sj-line);
}
.upload-panel, .paste-card { display: flex; flex-direction: column; }
.upload-toolbar, .choose-folder, .choose-files, .paste-actions, .expiry, .results-heading,
.counts, .actions, .actions-more, .auto-retry {
    display: flex;
    align-items: center;
    gap: 8px;
}
.upload-toolbar, .paste-actions { justify-content: space-between; }
.upload-toolbar {
    border-bottom: 1px solid var(--sj-line);
    margin-bottom: 22px;
}
.choose-folder, .actions-more {
    background: none;
    color: var(--sj-muted);
    appearance: none;
    border: 0;
    font: inherit;
    font-size: 13px;
    cursor: pointer;
    padding: 0;
    min-height: 36px;
}
.choose-folder:hover, .actions-more:hover { color: var(--sj-gold); }
.choose-folder .el-icon { font-size: 18px; }
.drop-area, .paste-card, .upload-card {
    flex: 1;
    min-width: 0;
    display: flex;
}
.drop-area {
    border: 1px dashed color-mix(in srgb, var(--sj-gold) 50%, var(--sj-line));
    background: color-mix(in srgb, var(--sj-accent-soft) 38%, var(--sj-surface));
    border-radius: 12px;
    min-height: 344px;
    position: relative;
    transition: background-color .2s, border-color .2s;
}
.drop-area:hover, .drop-area:focus-within, .drop-area.dragging {
    border-color: var(--sj-gold);
    background: var(--sj-accent-soft);
}
.drop-area:focus-within, .choose-folder:focus-visible, .actions-more:focus-visible {
    outline: 2px solid var(--sj-gold);
    outline-offset: 3px;
}
.upload-card :deep(.el-upload) {
    flex-direction: column;
    flex: 1;
    padding: 24px;
    justify-content: center;
    text-align: center;
    outline: none;
    color: var(--sj-text);
}
.upload-card :deep(.el-upload > *) { pointer-events: none; }
.drop-area.dragging .upload-card { pointer-events: none; }
.orbital-icon {
    width: 184px;
    color: var(--sj-gold);
    margin-bottom: 16px;
    transition: transform .24s ease;
}
.drop-area:is(:hover, .dragging) .orbital-icon { transform: translateY(-4px); }
.touch-title, .touch-hint { display: none; }
@media (pointer: coarse) {
    .touch-title, .touch-hint { display: block; }
    .touch-hint { margin-top: 8px; color: var(--sj-muted); font-size: 13px; }
    .upload-panel .drop-title, .upload-panel .paste-hint { display: none; }
}
.touch-title, .drop-title { font-size: clamp(19px, 2vw, 23px); line-height: 1.4; font-weight: 600; }
.paste-hint, .expiry { color: var(--sj-muted); font-size: 14px; line-height: 1.9; margin: 8px 0 0; }
.paste-hint kbd {
    margin-inline: 2px;
    font: 12px ui-monospace, monospace;
    border-radius: 5px;
    border: 1px solid var(--sj-line);
    padding: 2px 6px;
    background: var(--sj-surface);
}
.choose-files {
    margin-top: 24px;
    border-radius: 9px;
    color: var(--sj-on-gold);
    background: var(--sj-gold);
    padding: 0 24px;
    min-height: 44px;
    font-size: 15px;
    font-weight: 500;
    transition: filter .18s;
}
.drop-area:hover .choose-files { filter: brightness(1.09); }
.paste-card { gap: 16px; }
.url-input { flex: 1; display: flex; }
.url-input :deep(.el-textarea__inner) {
    min-height: 220px !important;
    resize: none;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px var(--sj-line);
    padding: 16px;
    background: var(--sj-inset);
    font-size: 15px;
    line-height: 1.65;
    color: var(--sj-text);
}
.url-input :deep(.el-textarea__inner:focus) { box-shadow: inset 0 0 0 1px var(--sj-gold); }
.paste-actions .el-button { min-height: 40px; padding-inline: 24px; }
.expiry { justify-content: center; }
.results { grid-column: 1 / -1; padding-block: 18px; }
.results-heading { gap: 18px; flex-wrap: wrap; padding-bottom: 14px; }
.results-heading h2 { margin: 0; font-size: 17px; font-weight: 600; }
.counts { color: var(--sj-muted); font-size: 13px; gap: 16px; }
.counts .error { color: var(--el-color-danger); }
.actions { margin-left: auto; }
.actions .el-icon { margin-right: 6px; }
.actions-more { padding-left: 8px; font-size: 18px; }

@media (max-width: 980px) {
    .upload-form { gap: 16px; grid-template-columns: minmax(0, 1fr) 320px; }
    .upload-panel, .results { padding: 12px 16px 16px; }
    .choose-folder span { display: none; }
    .choose-folder { justify-content: center; width: 36px; }
}
@media (max-width: 760px) {
    .upload-form { grid-template-columns: minmax(0, 1fr); }
    .upload-panel { padding: 6px 14px 14px; }
    .upload-toolbar { margin-bottom: 14px; }
    .drop-area { min-height: 256px; }
    .orbital-icon { width: 136px; margin-bottom: 9px; }
    .choose-files { margin-top: 16px; }
    .upload-card :deep(.el-upload) { padding: 18px 10px; }
    .paste-hint { font-size: 12px; }
    .paste-hint kbd { font-size: 11px; }
    .url-input :deep(.el-textarea__inner) { font-size: 16px; min-height: 180px !important; }
    .results { grid-row: 2; }
    .results-heading { gap: 10px; padding-bottom: 8px; }
    .actions { justify-content: space-between; width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
    .drop-area:is(:hover, .dragging) .orbital-icon { transform: none; }
}
</style>

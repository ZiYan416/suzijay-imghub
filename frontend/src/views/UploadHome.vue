<template>
    <div class="upload-page">
        <StudioNav active="upload" />
        <main class="workspace">
            <header class="workspace-heading" data-entry="down">
                <h1>{{ zh ? '上传文件' : 'Upload files' }}</h1>
                <div class="workspace-actions">
                    <button v-if="announcementAvailable" class="tool" type="button" @click="handleShowAnnouncement">
                        <el-icon><Bell /></el-icon>{{ $t('upload.announcement') }}
                    </button>
                    <button class="tool history" type="button" @click="showHistory = true">
                        <el-icon><Clock /></el-icon>{{ $t('upload.history') }}
                    </button>
                </div>
            </header>
            <UploadForm
                :selectedUrlForm="selectedUrlForm"
                :customerCompress="customerCompress"
                :compressQuality="compressQuality"
                :compressBar="compressBar"
                :serverCompress="serverCompress"
                :uploadChannel="uploadChannel"
                :channelName="channelName"
                :uploadNameType="uploadNameType"
                :useCustomUrl="useCustomUrl"
                :customUrlPrefix="customUrlPrefix"
                :autoRetry="autoRetry"
                :urlPrefix="urlPrefix"
                :uploadMethod="uploadMethod"
                :uploadFolder="uploadFolder"
                :convertToWebp="convertToWebp"
                :expire="uploadExpire"
                :expiryHint="expiryHint"
            >
                <template #methods>
                    <div class="method-switch" role="group" :aria-label="$t('upload.switchUploadMethod')">
                        <button type="button" :aria-pressed="uploadMethod === 'default'" @click="setUploadMethod('default')">
                            <el-icon><Upload /></el-icon>{{ zh ? '本地文件' : 'Local files' }}
                        </button>
                        <button type="button" :aria-pressed="uploadMethod === 'paste'" @click="setUploadMethod('paste')">
                            <el-icon><Link /></el-icon>{{ zh ? '通过链接' : 'From URL' }}
                        </button>
                    </div>
                </template>
                <template #options>
                    <aside class="options" data-entry="up">
                        <div class="panel-heading">
                            <h2>{{ $t('upload.settings') }}</h2>
                            <button type="button" class="tool advanced" @click="showCompressDialog = true">
                                <el-icon><Operation /></el-icon>{{ zh ? '高级' : 'Advanced' }}
                            </button>
                        </div>
                        <div class="settings-field">
                            <span class="field-label">{{ $t('upload.folderPlaceholder') }}</span>
                            <div class="folder-field">
                                <label>
                                    <el-icon><FolderOpened /></el-icon>
                                    <span class="sr-only">{{ $t('upload.folderPlaceholder') }}</span>
                                    <DirectorySuggestionInput
                                        v-if="showDirectorySuggestions"
                                        v-model="uploadFolder"
                                        class="folder-input"
                                        :placeholder="zh ? '/ 根目录' : '/ Root'"
                                        @blur="handleFolderInputBlur"
                                        @select="handleDirectorySelect"
                                    />
                                    <el-input
                                        v-else
                                        v-model="uploadFolder"
                                        class="folder-input"
                                        :placeholder="zh ? '/ 根目录' : '/ Root'"
                                        @blur="handleFolderInputBlur"
                                    />
                                </label>
                                <DirectoryTreePicker
                                    v-if="showDirectorySuggestions"
                                    :current-directory="uploadFolder"
                                    source="upload"
                                    @select="handleDirectorySelect"
                                >
                                    <template #trigger>
                                        <button class="pick-directory" type="button"
                                            :aria-label="zh ? '浏览目录' : 'Browse folders'" :title="zh ? '浏览目录' : 'Browse folders'">
                                            <el-icon><FolderChecked /></el-icon>
                                        </button>
                                    </template>
                                </DirectoryTreePicker>
                            </div>
                        </div>
                        <div class="settings-field">
                            <div class="format-heading">
                                <span class="field-label">{{ $t('settings.defaultCopyLink') }}</span>
                                <button type="button" class="link-settings" @click="showUrlDialog = true">
                                    {{ $t('settings.customLink') }}<el-icon><ArrowRight /></el-icon>
                                </button>
                            </div>
                            <el-segmented
                                v-model="selectedUrlForm"
                                :aria-label="$t('settings.defaultCopyLink')"
                                :options="copyFormats"
                                block
                                @change="changeUrlForm"
                            />
                        </div>
                        <div class="preprocessing">
                            <div class="setting">
                                <span>{{ zh ? '图片压缩' : 'Compress images' }}
                                    <small v-if="customerCompress">{{ zh ? '超过' : 'Over' }} {{ compressBar }} MB</small>
                                </span>
                                <el-switch v-model="customerCompress" :aria-label="$t('uploadSettings.fileCompress')" />
                            </div>
                            <div class="setting">
                                <span>{{ zh ? '转换为 WebP' : 'Convert to WebP' }}</span>
                                <el-switch v-model="convertToWebp" :aria-label="$t('uploadSettings.convertToWebp')" />
                            </div>
                        </div>
                        <button type="button" class="channel" @click="showCompressDialog = true">
                            <span><el-icon><Coin /></el-icon>{{ $t('uploadSettings.uploadChannel') }}</span>
                            <strong>{{ channelLabel }}<el-icon><ArrowRight /></el-icon></strong>
                        </button>
                    </aside>
                </template>
            </UploadForm>
        </main>
        <el-dialog :title="$t('settings.customLink')" v-model="showUrlDialog" :width="dialogWidth" class="settings-dialog settings-dialog-scope">
            <div class="dialog-section">
                <div class="section-header">
                    <span class="section-title">{{ $t('settings.customPrefix') }}</span>
                    <el-tooltip :content="$t('settings.customLinkTooltip')" placement="top" raw-content>
                        <font-awesome-icon icon="question-circle" class="section-help-icon"/>
                    </el-tooltip>
                </div>
                <div class="section-content">
                    <div v-if="userConfig?.urlPrefix" class="default-url-prefix">
                        <span>{{ $t('settings.currentDefaultUrlPrefix') }}</span>
                        <el-input
                            :model-value="userConfig.urlPrefix"
                            :title="userConfig.urlPrefix"
                            :aria-label="$t('settings.currentDefaultUrlPrefix')"
                            readonly
                            size="small"
                        />
                    </div>
                    <div class="setting-item">
                        <span class="setting-label">{{ $t('settings.enableCustom') }}</span>
                        <el-switch v-model="useCustomUrl" active-value="true" inactive-value="false" />
                    </div>
                    <div class="setting-item" v-if="useCustomUrl === 'true'">
                        <span class="setting-label">{{ $t('settings.customPrefix') }}</span>
                        <el-input v-model="customUrlPrefix" :placeholder="$t('settings.customPrefixPlaceholder')" class="setting-input"/>
                    </div>
                </div>
            </div>
            
            <div class="dialog-action">
                <el-button type="primary" @click="showUrlDialog = false" class="confirm-btn">{{ $t('settings.confirm') }}</el-button>
            </div>
        </el-dialog>
        <UploadSettingsDialog
            v-model="showCompressDialog"
            v-model:uploadChannel="uploadChannel"
            v-model:channelName="channelName"
            :availableChannels="availableChannels"
            :currentChannelList="currentChannelList"
            v-model:uploadFolder="uploadFolder"
            v-model:autoRetry="autoRetry"
            v-model:uploadNameType="uploadNameType"
            v-model:convertToWebp="convertToWebp"
            v-model:customerCompress="customerCompress"
            v-model:compressBar="compressBar"
            v-model:compressQuality="compressQuality"
            v-model:serverCompress="serverCompress"
            v-model:expire="expire"
            :fileExpiry="fileExpiry"
        />
        <el-dialog :title="$t('upload.announcementTitle')" v-model="showAnnouncementDialog" :width="dialogWidth" :show-close="false" :close-on-click-modal="false" :close-on-press-escape="false" center>
            <div v-html="announcementContent"></div>
            <template #footer>
                <span class="dialog-footer">
                    <el-button type="primary" @click="acknowledgeAnnouncement">{{ $t('upload.announcementAck') }}</el-button>
                </span>
            </template>
        </el-dialog>
        <UploadHistory :show="showHistory" @close="showHistory = false" />
    </div>
</template>

<script>
import UploadForm from '@/components/upload/UploadForm.vue'
import StudioNav from '@/components/StudioNav.vue'
import UploadHistory from '@/components/upload/UploadHistory.vue'
import UploadSettingsDialog from '@/components/upload/UploadSettingsDialog.vue'
import { EXPIRE_FOREVER, effectiveUploadExpire, formatExpireOption, getUploadFileExpiry, resolveUploadExpire } from '@/utils/fileExpiry'
import DirectoryTreePicker from '@/components/DirectoryTreePicker.vue'
import DirectorySuggestionInput from '@/components/DirectorySuggestionInput.vue'
import axios from '@/utils/axios'
import { mapGetters } from 'vuex'
import { validateFolderPath } from '@/utils/pathValidator'

export default {
    name: 'UploadHome',
    data() {
        return {
            selectedUrlForm: 'url',
            showUrlDialog: false,
            showCompressDialog: false,
            customerCompress: true, //上传前压缩
            compressQuality: 4, //压缩后大小
            compressBar: 5, //压缩阈值
            convertToWebp: false, //转换为WebP格式
            serverCompress: true, //服务器端压缩
            uploadChannel: '', //上传渠道
            channelName: '', //指定的渠道名称
            availableChannels: {}, //可用渠道列表
            uploadNameType: '', //上传文件命名方式
            customUrlPrefix: '', //自定义链接前缀
            useCustomUrl: 'false', //是否启用自定义链接格式
            autoRetry: true, //失败自动切换
            expire: '', // 文件有效期选项
            uploadMethod: 'default', //上传方式
            uploadFolder: '', // 上传文件夹
            showAnnouncementDialog: false, // 控制公告弹窗的显示
            announcementContent: '', // 公告内容
            displayedAnnouncementRefreshAt: null, // 当前弹窗所展示的公告版本
            showHistory: false,
            copyFormats: [
                { value: 'url', label: 'URL' },
                { value: 'md', label: 'Markdown' },
                { value: 'html', label: 'HTML' },
                { value: 'ubb', label: 'BBCode' }
            ]
        }
    },
    watch: {
        customerCompress(val) {
            this.updateCompressConfig('customerCompress', val)
        },
        compressQuality(val) {
            this.updateCompressConfig('compressQuality', val)
        },
        compressBar(val) {
            // 确保值在有效范围内
            if (val === null || val === undefined || val < 1) {
                this.compressBar = 1
                return
            }
            // 确保期望大小不超过压缩阈值
            if (this.compressQuality > val) {
                this.compressQuality = val
            }
            this.updateCompressConfig('compressBar', val)
        },
        serverCompress(val) {
            this.updateCompressConfig('serverCompress', val)
        },
        convertToWebp(val) {
            this.updateCompressConfig('convertToWebp', val)
        },
        uploadChannel(val) {
            this.updateStoreUploadChannel(val)
            // 切换渠道类型时，检查持久化的渠道名是否在新渠道列表中
            const newChannelList = this.availableChannels[val] || []
            const savedChannelName = this.storeChannelName
            if (savedChannelName && newChannelList.some(ch => ch.name === savedChannelName)) {
                // 持久化的渠道名在新渠道列表中，恢复它
                this.channelName = savedChannelName
            } else {
                // 否则清空
                this.channelName = ''
            }
        },
        channelName(val) {
            // 确保清空时保存空字符串而不是null
            this.$store.commit('setStoreChannelName', val || '')
        },
        uploadNameType(val) {
            this.updateStoreUploadNameType(val)
        },
        customUrlPrefix(val) {
            this.$store.commit('setCustomUrlSettings', { key: 'customUrlPrefix', value: val })
        },
        useCustomUrl(val) {
            this.$store.commit('setCustomUrlSettings', { key: 'useCustomUrl', value: val })
        },
        autoRetry(val) {
            this.$store.commit('setStoreAutoRetry', val)
        },
        expire(val) {
            this.$store.commit('setStoreExpire', val)
        },
        uploadFolder(val) {
            // 实时输入时用非 strict 模式，不检查末尾的单独 . 以允许继续输入如 .123
            if (this.validateUploadFolder(val, false)) {
                // 非 strict 通过后，再用 strict 模式静默检查，只有完全合法才更新 store
                const strictResult = validateFolderPath(val, { strict: true })
                if (strictResult.valid) {
                    this.$store.commit('setStoreUploadFolder', val)
                }
                // strict 不通过时不更新 store，等失焦时提示并回滚
            } else {
                this.$nextTick(() => {
                    this.uploadFolder = this.storeUploadFolder
                })
            }
        }
    },
    computed: {
        ...mapGetters(['userConfig', 'uploadCopyUrlForm', 'compressConfig', 'storeUploadChannel', 'storeChannelName', 'storeUploadNameType', 'customUrlSettings', 'storeAutoRetry', 'storeUploadMethod', 'storeUploadFolder', 'storeExpire']),
        // 文件有效期（未开启或后端不支持时为 undefined）
        fileExpiry() {
            return getUploadFileExpiry(this.userConfig)
        },
        // 实际发送的 expire 参数：不允许自选时不发送，选择失效时退回默认值
        uploadExpire() {
            return resolveUploadExpire(this.fileExpiry, this.expire)
        },
        expiryHint() {
            const option = effectiveUploadExpire(this.fileExpiry, this.uploadExpire)
            return option === EXPIRE_FOREVER ? '' : this.$t('fileExpiry.uploadHint', { duration: formatExpireOption(option, this.$t) })
        },
        zh() {
            return this.$i18n.locale === 'zh-CN'
        },
        channelLabel() {
            const labels = { telegram: 'Telegram', cfr2: 'Cloudflare R2', s3: 'S3', discord: 'Discord', huggingface: 'Hugging Face', webdav: 'WebDAV' }
            return this.channelName || labels[this.uploadChannel] || this.uploadChannel
        },
        dialogWidth() {
            return 'min(520px, 92vw)'
        },
        urlPrefix() {
            // 全局自定义链接前缀
            return this.userConfig?.urlPrefix || `${window.location.protocol}//${window.location.host}/file/`
        },
        announcementAvailable() {
            return !!this.userConfig?.announcement
        },
        // 是否显示目录候选项（从 userConfig 获取）
        showDirectorySuggestions() {
            return this.userConfig?.showDirectorySuggestions ?? false
        },
        // 当前渠道类型对应的渠道列表
        currentChannelList() {
            return this.availableChannels[this.uploadChannel] || []
        }
    },
    mounted() {
        // 读取用户选择的链接格式
        this.selectedUrlForm = this.uploadCopyUrlForm || 'url'
        // 读取用户选择的压缩设置（优先用户设置，其次系统默认配置）
        this.customerCompress = this.compressConfig.customerCompress ?? this.parseBoolean(this.userConfig?.defaultCustomerCompress, true)
        this.compressQuality = this.compressConfig.compressQuality ?? this.parseNumber(this.userConfig?.defaultCompressQuality, 4)
        this.compressBar = this.compressConfig.compressBar ?? this.parseNumber(this.userConfig?.defaultCompressBar, 5)
        this.serverCompress = this.compressConfig.serverCompress ?? true
        this.convertToWebp = this.compressConfig.convertToWebp ?? this.parseBoolean(this.userConfig?.defaultConvertToWebp, false)
        // 读取用户选择的上传渠道
        this.uploadChannel = this.storeUploadChannel || this.userConfig?.defaultUploadChannel || 'telegram'
        // 用户定义的失败自动切换
        this.autoRetry = this.storeAutoRetry
        // 上次选择的文件有效期
        this.expire = this.storeExpire || ''
        // 读取用户选择的上传文件命名方式
        this.uploadNameType = this.storeUploadNameType || this.userConfig?.defaultUploadNameType || 'default'
        // 读取用户自定义链接格式
        this.customUrlPrefix = this.customUrlSettings.customUrlPrefix
        this.useCustomUrl = this.customUrlSettings.useCustomUrl
        // 读取用户偏好的上传方式
        this.uploadMethod = this.storeUploadMethod
        // 获取可用渠道列表
        this.fetchAvailableChannels()
        // 读取用户设置的上传文件夹
        this.uploadFolder = this.storeUploadFolder || this.userConfig?.defaultUploadFolder || ''

        this.showAnnouncementIfNeeded()
    },
    components: {
        UploadForm,
        StudioNav,
        UploadHistory,
        UploadSettingsDialog,
        DirectoryTreePicker,
        DirectorySuggestionInput
    },
    methods: {
        // 获取可用渠道列表
        async fetchAvailableChannels() {
            try {
                const response = await axios.get('/api/channels', { withAuthCode: true })
                if (response.data) {
                    this.availableChannels = response.data
                    // 恢复渠道名称：优先持久化的值，其次系统默认配置
                    const savedChannelName = this.storeChannelName
                    const defaultChannelName = this.userConfig?.defaultChannelName
                    const currentChannelList = this.availableChannels[this.uploadChannel] || []
                    
                    // 如果用户主动清空过（savedChannelName === ''），则保持为空
                    // 如果从未选择过（savedChannelName === null/undefined），则使用默认值
                    if (savedChannelName && currentChannelList.some(ch => ch.name === savedChannelName)) {
                        this.channelName = savedChannelName
                    } else if (savedChannelName === '' || savedChannelName === null || savedChannelName === undefined) {
                        // 用户主动清空或从未选择，检查是否使用默认值
                        if (savedChannelName !== '' && defaultChannelName && currentChannelList.some(ch => ch.name === defaultChannelName)) {
                            this.channelName = defaultChannelName
                        }
                        // 如果 savedChannelName === ''，说明用户主动清空，保持为空
                    }
                }
            } catch (error) {
                console.error('Failed to fetch available channels:', error)
            }
        },
        // 验证上传文件夹路径的合法性
        validateUploadFolder(path, strict = true) {
            // 自动补全前导 /
            if (path && !path.startsWith('/')) {
                path = '/' + path
                this.uploadFolder = path
            }
            const result = validateFolderPath(path, { strict })
            if (!result.valid) {
                this.$message.error(result.error)
                return false
            }
            return true
        },
        handleFolderInputBlur() {
            // 失焦时自动补全前导 /
            if (this.uploadFolder && !this.uploadFolder.startsWith('/')) {
                this.uploadFolder = '/' + this.uploadFolder
            }
            // 失焦时做完整校验（包括末尾单独的 .）
            if (!this.validateUploadFolder(this.uploadFolder, true)) {
                this.$nextTick(() => {
                    this.uploadFolder = this.storeUploadFolder
                })
            }
        },
        // 解析布尔值
        parseBoolean(value, defaultValue) {
            if (value === undefined || value === null) return defaultValue
            if (typeof value === 'boolean') return value
            if (typeof value === 'string') return value === 'true'
            return defaultValue
        },
        // 解析数字
        parseNumber(value, defaultValue) {
            if (value === undefined || value === null) return defaultValue
            const num = parseFloat(value)
            return isNaN(num) ? defaultValue : num
        },
        changeUrlForm() {
            this.$store.commit('setUploadCopyUrlForm', this.selectedUrlForm)
        },
        updateCompressConfig(key, value) {
            this.$store.commit('setCompressConfig', { key, value })
        },
        updateStoreUploadChannel(value) {
            this.$store.commit('setStoreUploadChannel', value)
        },
        updateStoreUploadNameType(value) {
            this.$store.commit('setStoreUploadNameType', value)
        },
        setUploadMethod(method) {
            this.uploadMethod = method
            this.$store.commit('setUploadMethod', method)
        },
        handleShowAnnouncement() {
            const announcement = this.userConfig?.announcement
            if (announcement) {
                this.openAnnouncement(announcement)
            } else {
                this.$message.info(this.$t('upload.noAnnouncement'))
            }
        },
        getAnnouncementRefreshAt() {
            const refreshAt = Number(this.userConfig?.announcementRefreshAt)
            return Number.isFinite(refreshAt) && refreshAt > 0 ? refreshAt : null
        },
        openAnnouncement(announcement) {
            this.announcementContent = announcement
            this.displayedAnnouncementRefreshAt = this.getAnnouncementRefreshAt()
            this.showAnnouncementDialog = true
        },
        showAnnouncementIfNeeded() {
            const announcement = this.userConfig?.announcement
            if (!announcement) return

            const refreshAt = this.getAnnouncementRefreshAt()
            if (refreshAt) {
                const acknowledgedRefreshAt = Number(localStorage.getItem('announcementAcknowledgedRefreshAt'))
                if (!Number.isFinite(acknowledgedRefreshAt) || refreshAt > acknowledgedRefreshAt) {
                    this.openAnnouncement(announcement)
                }
                return
            }

            // 尚未产生刷新时间的旧公告在升级后再展示一次，确认后使用新版时间标记。
            if (!localStorage.getItem('announcementAcknowledgedAt')) {
                this.openAnnouncement(announcement)
            }
        },
        acknowledgeAnnouncement() {
            localStorage.setItem('announcementAcknowledgedAt', String(Date.now()))

            if (this.displayedAnnouncementRefreshAt) {
                localStorage.setItem(
                    'announcementAcknowledgedRefreshAt',
                    String(this.displayedAnnouncementRefreshAt)
                )
            }

            this.showAnnouncementDialog = false
        },
        // 处理目录选择
        handleDirectorySelect(path) {
            // 填入选择的目录路径
            this.uploadFolder = path
            // 触发路径验证逻辑
            if (this.validateUploadFolder(path, true)) {
                this.$store.commit('setStoreUploadFolder', path)
            }
        }
    }
}
</script>

<style scoped>
.upload-page {
    color: var(--sj-text);
    background: var(--sj-bg);
    min-height: 100dvh;
    text-align: left;
}
.workspace {
    width: min(1250px, 100% - 2 * var(--sj-gutter));
    margin: 0 auto;
    padding: 34px 0 48px;
}
.workspace-heading, .workspace-actions, .panel-heading, .format-heading, .setting,
.channel, .channel span, .channel strong, .folder-field, .folder-field label, .tool,
.method-switch, .method-switch button, .link-settings, .pick-directory {
    display: flex;
    align-items: center;
    gap: 8px;
}
.workspace-heading, .panel-heading, .format-heading, .setting, .channel { justify-content: space-between; }
.workspace-heading { margin-bottom: 24px; }
h1, h2 { margin: 0; font-weight: 600; }
h1 { font: var(--sj-heading); letter-spacing: .02em; }
h2 { font-size: 18px; }
.workspace button {
    background: none;
    border: 0;
    padding: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
    transition: color .18s ease, border-color .18s ease, background-color .18s ease;
}
.workspace button:focus-visible {
    outline: 2px solid var(--sj-gold);
    outline-offset: 3px;
}
.workspace button:hover { color: var(--sj-gold); }
.workspace .tool {
    padding: 0 15px;
    height: 40px;
    border: 1px solid var(--sj-line);
    border-radius: 20px;
    background: var(--sj-surface);
    font-size: 14px;
    white-space: nowrap;
}
.workspace .tool:hover { border-color: var(--sj-gold); }
.workspace .el-icon { font-size: 17px; }
.method-switch { background: var(--sj-inset); border-radius: 13px; padding: 4px; gap: 2px; }
.method-switch button {
    justify-content: center;
    box-sizing: border-box;
    min-height: 32px;
    padding-inline: 14px;
    border-radius: 10px;
    font-size: 14px;
    gap: 6px;
    color: var(--sj-muted);
    white-space: nowrap;
}
.method-switch button[aria-pressed=true] {
    font-weight: 600;
    color: var(--sj-text);
    background: var(--sj-surface);
    box-shadow: 0 1px 4px #31261121, 0 0 0 1px #31261106;
}
.method-switch button[aria-pressed=true] .el-icon { color: var(--sj-gold); }
.options {
    background: var(--sj-surface);
    border: 1px solid var(--sj-line);
    border-radius: var(--sj-radius);
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 24px;
    padding: 24px;
    font-size: 14px;
}
.options .advanced, .options .link-settings {
    gap: 5px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--sj-muted);
    font-size: 13px;
}
.options .advanced { height: 32px; color: var(--sj-accent); }
.options .link-settings .el-icon, .channel strong .el-icon { font-size: 12px; }
.field-label { font-weight: 500; }
.settings-field { display: grid; gap: 10px; }
.folder-field {
    border: 1px solid var(--sj-line);
    padding: 0 10px 0 13px;
    border-radius: 9px;
    color: var(--sj-muted);
    background: var(--sj-inset);
    min-height: 42px;
}
.folder-field:focus-within { border-color: var(--sj-gold); }
.folder-field label { min-width: 0; flex: 1; }
.folder-field .folder-input { min-width: 0; flex: 1; }
.folder-input :deep(.el-input__wrapper) {
    padding: 0;
    box-shadow: none;
    background: transparent;
}
.folder-input :deep(.el-input__inner) { color: var(--sj-text); }
.folder-field .pick-directory { padding: 6px; color: var(--sj-gold); }
.sr-only {
    position: absolute;
    overflow: hidden;
    clip-path: inset(50%);
    width: 1px;
    height: 1px;
}
.settings-field :deep(.el-segmented) {
    --el-segmented-bg-color: var(--sj-inset);
    --el-segmented-color: var(--sj-muted);
    --el-segmented-item-selected-color: var(--sj-text);
    --el-segmented-item-selected-bg-color: var(--sj-surface);
    --el-segmented-item-selected-disabled-bg-color: var(--sj-surface);
    --el-segmented-item-hover-bg-color: var(--sj-accent-soft);
    --el-segmented-item-hover-color: var(--sj-text);
    --el-border-radius-base: 9px;
    font-size: 13px;
    height: 40px;
    padding: 4px;
    border: 1px solid var(--sj-line);
}
.settings-field :deep(.el-segmented__group) { grid-template-columns: .8fr 1.4fr .9fr 1fr; }
.settings-field :deep(.el-segmented__item) { padding: 0 3px; }
.settings-field :deep(.el-segmented__item-selected) { box-shadow: 0 1px 4px #23180e1c; }
.settings-field :deep(.el-segmented__item.is-selected) { font-weight: 600; }
.preprocessing {
    display: grid;
    gap: 9px;
    border-top: 1px solid var(--sj-line);
    padding-top: 16px;
}
.setting small { display: inline-block; color: var(--sj-muted); margin-left: 5px; font-size: 12px; }
.setting .el-switch { --el-switch-on-color: var(--sj-gold); }
.options .channel {
    border-top: 1px solid var(--sj-line);
    padding: 18px 0 0;
    margin-top: auto;
    color: var(--sj-muted);
    font-size: 13px;
}
.channel span { flex-shrink: 0; }
.channel strong { color: var(--sj-text); font-weight: 500; word-break: break-all; }
.channel:hover strong { color: var(--sj-gold); }

@media (max-width: 1220px) {
    .options { padding: 20px; gap: 18px; }
}
@media (max-width: 850px) {
    .workspace { padding-block: 18px 12px; }
    .workspace-heading { margin-bottom: 18px; }
    .workspace-heading .tool { padding: 0 10px; gap: 5px; height: 36px; font-size: 13px; }
    .workspace-heading h1 { font-size: 28px; }
    .workspace-heading { flex-wrap: wrap; }
    .workspace-actions { gap: 6px; }
    .method-switch button { min-height: 36px; }
    .options { padding: 16px 18px 20px; }
    .folder-input :deep(.el-input__inner) { font-size: 16px; }
}
@media (max-width: 380px) {
    .method-switch button { font-size: 13px; padding-inline: 8px; }
    .method-switch button .el-icon { display: none; }
    .settings-field :deep(.el-segmented) { font-size: 12px; }
    .workspace-heading h1 { font-size: 24px; }
    .workspace-heading .tool { padding-inline: 8px; }
    .workspace-heading .tool .el-icon { display: none; }
}
</style>

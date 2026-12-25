<template>
  <div id="appChatPage">
    <!-- 顶部栏 -->
    <div class="header-bar">
      <div class="header-left">
        <h1 class="app-name">{{ appInfo?.appName || '网站生成器' }}</h1>
        <a-tag v-if="appInfo?.codeGenType" color="blue" class="code-gen-type-tag">
          {{ formatCodeGenType(appInfo.codeGenType) }}
        </a-tag>
      </div>
      <div class="header-right">
        <a-button type="default" @click="showAppDetail">
          <template #icon>
            <InfoCircleOutlined />
          </template>
          应用详情
        </a-button>
        <a-button
            type="default"
            :disabled="!isOwner || isGenerating"
            :loading="regenLoading"
            @click="startChangePlan"
        >
          <template #icon>
            <SwapOutlined />
          </template>
          换个方案
        </a-button>
        <a-button
            type="primary"
            ghost
            @click="downloadCode"
            :loading="downloading"
            :disabled="!isOwner"
        >
          <template #icon>
            <DownloadOutlined />
          </template>
          下载代码
        </a-button>
        <a-button type="primary" @click="deployApp" :loading="deploying">
          <template #icon>
            <CloudUploadOutlined />
          </template>
          部署
        </a-button>
        <a-tooltip v-if="appInfo?.deployUrl" title="复制部署地址">
          <a-button @click="copyDeployUrl">
            <template #icon><CopyOutlined /></template>
            复制部署地址
          </a-button>
        </a-tooltip>
      </div>
    </div>

    <!-- 换方案要等模型十几秒，只让按钮转圈用户会以为没反应 -->
    <div v-if="regenLoading" class="regen-progress-bar">
      <PlanProgressBar
        :active="regenLoading"
        :text="regenPhase"
        :elapsed="regenElapsed"
        :slow-after="16"
        @cancel="cancelRegenPlan"
      />
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content">
      <!-- 左侧对话/生成区域 -->
      <div class="chat-section">
        <div class="chat-header">
          <h3 class="chat-header-title">对话生成</h3>
          <span class="chat-header-sub" v-if="appInfo?.codeGenType">
            {{ formatCodeGenType(appInfo.codeGenType) }} · 自然语言驱动
          </span>
          <button
            v-if="hasThinkingBlocks"
            type="button"
            class="thinking-all-toggle"
            @click="allThinkingExpanded = !allThinkingExpanded"
          >
            {{ allThinkingExpanded ? '收起全部思考' : '展开全部思考' }}
          </button>
        </div>
        <!-- 消息区域 -->
        <div class="messages-container" ref="messagesContainer" @scroll="onMessagesScroll">
          <!-- 加载更多按钮 -->
          <div v-if="hasMoreHistory" class="load-more-container">
            <a-button type="link" @click="loadMoreHistory" :loading="loadingHistory" size="small">
              加载更多历史消息
            </a-button>
          </div>
          <div v-for="(message, index) in messages" :key="index" :id="`msg-${index}`" class="message-item">
            <div v-if="message.type === 'user'" class="user-message">
              <div class="user-message-body">
                <div class="message-content">{{ message.content }}</div>
                <div v-if="message.attachments && message.attachments.length > 0" class="message-attachments">
                  <button
                    v-for="(att, idx) in message.attachments"
                    :key="att.id ?? idx"
                    type="button"
                    class="message-attachment-chip"
                    @click="openAttachmentDetail(att)"
                  >
                    {{ att.fileName || '附件' }}
                  </button>
                </div>
              </div>
              <div class="message-avatar">
                <a-avatar :src="loginUserStore.loginUser.userAvatar" />
              </div>
            </div>
            <div v-else class="ai-message">
              <div class="message-avatar">
                <a-avatar :src="aiAvatar" class="ai-avatar-chip" />
              </div>
              <div class="message-content">
                <template v-if="message.blocks?.length">
                <template v-for="(block, bIdx) in message.blocks" :key="bIdx">
                <div v-if="block.type === 'thinking'" class="thinking-bubble">
                  <div class="thinking-header" @click="toggleThinkingBlock(message, block)">
                    <svg t="1778761273516" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="5798" width="16" height="16"><path d="M592.8448 426.5984l47.104-47.104c8.7552 8.8576 17.408 17.7152 25.7536 26.624l-48.2816 45.7216a1274.88 1274.88 0 0 0-24.576-25.2416zM847.36 857.7024c-25.1904 25.2416-60.5696 31.232-95.232 28.0064-34.8672-3.2768-74.24-16.384-115.2-36.0448-82.2272-39.5776-177.6128-109.4144-267.7248-199.5264a1370.0096 1370.0096 0 0 1-16.2304-16.5376l24.0128-23.0912 23.8592-23.1424c5.12 5.2736 10.24 10.4448 15.4624 15.6672 86.272 86.272 175.616 151.0912 249.4464 186.624 37.0688 17.8688 68.5056 27.4944 92.672 29.7984 24.3712 2.304 36.2496-3.2256 41.8816-8.8576 7.168-7.168 13.824-24.832 5.4784-62.4128-7.9872-35.9936-28.3136-81.92-60.4672-133.4272l56.4224-35.2768c34.4064 55.04 58.7776 108.1344 69.0176 154.2144 9.9328 44.544 8.4992 92.16-23.3472 124.0064zM208.8448 219.0336c-7.5264 7.5264-14.336 26.5728-4.4544 66.9696 9.472 38.5536 32.256 87.5008 67.7376 141.9264l-27.904 18.1248-27.8528 18.176C178.688 406.3744 151.6544 350.3104 139.776 301.824c-11.4688-46.592-11.1104-96.7168 22.016-129.8432 25.2416-25.2416 60.6208-31.232 95.232-28.0064 34.9184 3.2768 74.3424 16.384 115.2512 36.0448 82.2272 39.5776 177.5104 109.4144 267.6224 199.5264l-47.104 47.104c-86.2208-86.272-175.5648-151.04-249.344-186.624-37.12-17.8176-68.5568-27.4944-92.672-29.7984-24.4224-2.304-36.352 3.1744-41.9328 8.8064z" p-id="5799" fill="#cdcdcd"></path><path d="M416.3584 426.5984l-47.104-47.104c8.8576-8.8064 17.7152-17.408 26.624-25.8048l45.7728 48.3328c-8.448 7.9872-16.896 16.2304-25.2928 24.576zM847.5648 172.032c25.2416 25.1904 31.232 60.5696 28.0064 95.232-3.328 34.8672-16.384 74.24-36.096 115.2-39.5776 82.2272-109.4144 177.6128-199.5264 267.7248-5.4784 5.4784-10.9568 10.9056-16.4864 16.2304l-23.1424-24.0128-23.0912-23.8592 15.6672-15.4624c86.2208-86.272 151.04-175.616 186.624-249.4464 17.8176-37.0688 27.4944-68.4544 29.7984-92.672 2.2528-24.3712-3.2256-36.2496-8.8576-41.8816-7.168-7.168-24.8832-13.824-62.4128-5.4784-35.9936 7.9872-81.92 28.3136-133.4784 60.4672l-35.2256-56.4224c54.9888-34.4064 108.0832-58.7776 154.2144-69.0176 44.544-9.9328 92.16-8.4992 124.0064 23.3472z" p-id="5800" fill="#cdcdcd"></path><path d="M208.8448 810.5984c7.5264 7.5264 26.5728 14.336 66.9696 4.4544 38.5536-9.4208 87.5008-32.256 141.9264-67.7376l18.1248 27.904 18.176 27.8528c-57.856 37.7344-113.92 64.7168-162.4064 76.6464-46.592 11.4176-96.7168 11.1104-129.8432-22.016-25.2416-25.2416-31.2832-60.672-28.0064-95.232 3.2768-34.9696 16.384-74.3424 36.0448-115.3024 39.5776-82.176 109.4144-177.5104 199.5264-267.6224l47.0528 47.104c-86.272 86.2208-151.04 175.616-186.5728 249.3952-17.8176 37.0688-27.5456 68.5056-29.7984 92.672-2.304 24.3712 3.1744 36.3008 8.8064 41.8816zM554.0864 554.752A60.928 60.928 0 1 1 467.968 468.5312a60.928 60.928 0 0 1 86.1696 86.2208z" p-id="5801" fill="#cdcdcd"></path><path d="M522.1888 522.752a15.8208 15.8208 0 1 0-22.3744 0l-31.9488 32-4.096-4.608a60.928 60.928 0 1 1 90.368 4.608l-4.6592 4.1984a60.9792 60.9792 0 0 1-81.6128-4.1984l31.9488-31.9488c6.144 6.144 16.1792 6.144 22.3744 0z" p-id="5802" fill="#cdcdcd"></path></svg>
                    <span>深度思考</span>
                    <span v-if="message.loading && !message.content" class="thinking-hint">思考中…</span>
                    <span class="thinking-toggle">{{ block.expanded || allThinkingExpanded ? '收起 ▲' : '展开 ▼' }}</span>
                  </div>
                  <div v-if="block.expanded || allThinkingExpanded" class="thinking-body">
                    <MarkdownRenderer :content="block.text" />
                  </div>
                </div>
                <div v-else-if="block.type === 'tool'" class="tool-call-block" :class="`is-${block.status || 'success'}`">
                  <div class="tool-call-row">
                    <span class="tool-call-icon"><ToolIcon :name="block.toolName" /></span>
                    <span class="tool-call-text">{{ block.text }}</span>
                    <button
                      v-if="block.detail"
                      type="button"
                      class="tool-call-toggle"
                      @click="block.expanded = !block.expanded"
                    >
                      {{ block.expanded ? '收起' : '详情' }}
                    </button>
                  </div>
                  <div v-if="block.expanded && block.detail" class="tool-call-detail">
                    <MarkdownRenderer :content="block.detail" />
                  </div>
                </div>
                <MarkdownRenderer v-else-if="block.text" :content="block.text" :streaming="message.loading" />
                </template>
                </template>
                <MarkdownRenderer v-if="!message.blocks?.length && message.content" :content="message.content" :streaming="message.loading" />
                <div v-if="message.loading" class="loading-indicator">
                  <a-spin size="small" />
                  <span>AI 正在思考...</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <!-- 浮动工具：对话目录 / 回到顶部 / 回到底部 -->
        <div class="chat-tools">
          <a-popover
            v-model:open="outlineOpen"
            placement="left"
            trigger="click"
            :overlay-style="{ padding: '8px' }"
          >
            <template #content>
              <div class="outline-list">
                <p v-if="chatOutline.length === 0" class="outline-empty">还没有对话内容</p>
                <button
                  v-for="item in chatOutline"
                  :key="item.index"
                  type="button"
                  class="outline-item"
                  @click="jumpToMessage(item.index)"
                >
                  <span class="outline-index">{{ item.round }}</span>
                  <span class="outline-text">{{ item.label }}</span>
                </button>
              </div>
            </template>
            <button class="chat-tool-btn" title="对话目录">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="8" y1="6" x2="20" y2="6" />
                <line x1="8" y1="12" x2="20" y2="12" />
                <line x1="8" y1="18" x2="20" y2="18" />
                <circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </button>
          </a-popover>

          <transition name="fade">
            <button v-if="showScrollTop" class="chat-tool-btn" title="回到顶部" @click="scrollToTop">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="6 15 12 9 18 15"/></svg>
            </button>
          </transition>

          <transition name="fade">
            <button v-if="showScrollDown" class="chat-tool-btn" title="回到底部" @click="scrollToBottom">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </transition>
        </div>

        <!-- 选中元素信息展示 -->
        <a-alert
            v-if="selectedElementInfo"
            class="selected-element-alert"
            type="info"
            closable
            @close="clearSelectedElement"
        >
          <template #message>
            <div class="selected-element-info">
              <div class="element-header">
                <span class="element-tag">
                  选中元素：{{ selectedElementInfo.tagName.toLowerCase() }}
                </span>
                <span v-if="selectedElementInfo.id" class="element-id">
                  #{{ selectedElementInfo.id }}
                </span>
                <span v-if="selectedElementInfo.className" class="element-class">
                  .{{ selectedElementInfo.className.split(' ').join('.') }}
                </span>
              </div>
              <div class="element-details">
                <div v-if="selectedElementInfo.textContent" class="element-item">
                  内容: {{ selectedElementInfo.textContent.substring(0, 50) }}
                  {{ selectedElementInfo.textContent.length > 50 ? '...' : '' }}
                </div>
                <div v-if="selectedElementInfo.pagePath" class="element-item">
                  页面路径: {{ selectedElementInfo.pagePath }}
                </div>
                <div class="element-item">
                  选择器:
                  <code class="element-selector-code">{{ selectedElementInfo.selector }}</code>
                </div>
              </div>
            </div>
          </template>
        </a-alert>

        <!-- 用户消息输入框 -->
        <div class="input-container">
          <div class="upload-preview" v-if="uploadedFiles.length > 0">
            <span v-for="(file, index) in uploadedFiles" :key="index" class="upload-file">
              <span class="upload-file-text">{{ file.name }}</span>
              <CloseOutlined class="upload-file-close" @click="removeFile(index)" />
            </span>
          </div>
          <div class="input-wrapper">
            <a-tooltip v-if="!isOwner" title="无法在别人的作品下对话哦~" placement="top">
              <a-textarea
                  v-model:value="userInput"
                  :placeholder="getInputPlaceholder()"
                  :rows="4"
                  :maxlength="1000"
                  @keydown.enter.prevent="sendMessage"
                  :disabled="isGenerating || !isOwner"
              />
            </a-tooltip>
            <a-textarea
                v-else
                v-model:value="userInput"
                :placeholder="getInputPlaceholder()"
                :rows="4"
                :maxlength="1000"
                @keydown.enter.prevent="sendMessage"
                :disabled="isGenerating"
            />
            <div class="input-actions">
              <label class="upload-label" title="上传图片或文本文件">
                <CloudUploadOutlined style="font-size: 16px;" />
                <span style="margin-left: 4px;">上传</span>
                <input
                    type="file"
                    accept="image/*,.txt"
                    multiple
                    style="display: none"
                    @change="onFileChange"
                />
              </label>
              <div class="input-actions-center">
                <a-tooltip title="RAG:开启后 AI 会从已部署的模板库中检索风格相似的代码块作为参考">
                  <label class="glass-toggle" :class="{ active: useRag }">
                    <input type="checkbox" v-model="useRag" style="display: none" />
                    <span class="glass-toggle-track">
                      <span class="glass-toggle-knob">R</span>
                    </span>
                  </label>
                </a-tooltip>
                <a-select
                    v-model:value="selectedModel"
                    :options="modelOptions"
                    :disabled="isGenerating"
                    size="small"
                    class="model-select"
                    placeholder="默认模型"
                />
              </div>
              <div class="input-actions-end">
              <a-button
                  v-if="isGenerating"
                  class="stop-button"
                  danger
                  @click="stopGeneration"
              >
                <template #icon>
                  <CloseOutlined />
                </template>
                停止
              </a-button>
              <a-button
                  v-else
                  class="send-button"
                  type="primary"
                  @click="sendMessage"
                  :disabled="!isOwner"
              >
                <template #icon>
                  <SendOutlined />
                </template>
              </a-button>
            </div>
            </div>
          </div>
        </div>
      </div>
      <!-- 右侧网页展示区域 -->
      <div class="preview-section">
        <div class="preview-header">
          <h3>生成后的网页展示</h3>
          <div class="preview-actions">
            <a-button
                v-if="isOwner && previewUrl"
                type="link"
                :danger="isEditMode"
                @click="toggleEditMode"
                :class="{ 'edit-mode-active': isEditMode }"
                style="padding: 0; height: auto; margin-right: 12px"
            >
              <template #icon>
                <EditOutlined />
              </template>
              {{ isEditMode ? '退出编辑' : '编辑模式' }}
            </a-button>
            <a-button v-if="previewUrl" type="link" @click="openInNewTab">
              <template #icon>
                <ExportOutlined />
              </template>
              新窗口打开
            </a-button>
          </div>
        </div>
        <div class="preview-content">
          <div v-if="!previewUrl && !isGenerating" class="preview-placeholder">
            <div class="placeholder-icon">🌐</div>
            <p>网站文件生成完成后将在这里展示</p>
          </div>
          <div v-else-if="isGenerating" class="preview-loading">
            <a-spin size="large" class="preview-spinner" />
            <p class="preview-loading-text">正在生成网站</p>
          </div>
          <iframe
              v-else
              :src="previewUrl"
              class="preview-iframe"
              frameborder="0"
              @load="onIframeLoad"
          ></iframe>
        </div>
      </div>
    </div>

    <!-- 应用详情弹窗 -->
    <AppDetailModal
        v-model:open="appDetailVisible"
        :app="appInfo"
        :show-actions="isOwner || isAdmin"
        @edit="editApp"
        @delete="deleteApp"
    />

    <!-- 换方案：重新出一批设计方向，选定后清空代码重做 -->
    <PlanChoiceModal
        :open="regenPlanOpen"
        :plans="regenPlans"
        :loading="regenLoading"
        title="换个方向"
        description="下面是和当前方向不同的备选；选定后会清空已生成的代码，按新方案从头重做。"
        hide-skip
        confirm-text="用这个方案重做"
        @confirm="onRegenPlanConfirm"
        @skip="onRegenPlanCancel"
        @cancel="onRegenPlanCancel"
    />

    <!-- 部署成功弹窗 -->
    <DeploySuccessModal
        v-model:open="deployModalVisible"
        :deploy-url="deployUrl"
        @open-site="openDeployedSite"
    />

    <!-- 附件详情弹窗：文本显示全文，图片显示预览 -->
    <a-modal
      v-model:open="attachmentDetailVisible"
      :title="attachmentDetail?.fileName || '附件详情'"
      :footer="null"
      width="720px"
      destroy-on-close
    >
      <a-spin :spinning="attachmentDetailLoading">
        <template v-if="attachmentDetail">
          <template v-if="attachmentDetail.fileType === 'image'">
            <img
              v-if="attachmentDetail.url"
              :src="attachmentDetail.url"
              :alt="attachmentDetail.fileName"
              class="attachment-detail-image"
            />
            <p v-else class="attachment-detail-empty">图片地址不可用</p>
          </template>
          <pre v-else class="attachment-detail-content">{{ attachmentDetail.content || '（无内容）' }}</pre>
        </template>
      </a-spin>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
// 显式命名：BasicLayout 里的 keep-alive 用 include=['AppChatPage'] 匹配这个名字
defineOptions({ name: 'AppChatPage' })

import { ref, onMounted, nextTick, onUnmounted, onActivated, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import { useLoginUserStore } from '@/stores/loginUser'
import { useGenerationStore } from '@/stores/generation'
import { getLoginUser } from '@/api/userController'
import {
  cancelAppGeneration,
  getAppVoById,
  deployApp as deployAppApi,
  deleteApp as deleteAppApi,
} from '@/api/appController'
import { listAppChatHistory, getAttachmentContent } from '@/api/chatHistoryController'
import { generateAppPlan, restartGeneration, type AppPlanItem } from '@/api/appPlanController'
import { CodeGenTypeEnum, formatCodeGenType } from '@/utils/codeGenTypes'
import { DEFAULT_MODEL_NAME, loadModelOptions, pickDefaultModelName } from '@/utils/aiModels'
import request from '@/request'

import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import ToolIcon from '@/components/ToolIcon.vue'
import AppDetailModal from '@/components/AppDetailModal.vue'
import DeploySuccessModal from '@/components/DeploySuccessModal.vue'
import PlanChoiceModal from '@/components/PlanChoiceModal.vue'
import PlanProgressBar from '@/components/PlanProgressBar.vue'
import axios from 'axios'
import { PLAN_STAGES, PLAN_TIMEOUT_MS, useStageProgress } from '@/utils/useStageProgress'
import aiAvatar from '@/assets/aiAvatar.png'
import { API_BASE_URL, getStaticPreviewUrl } from '@/config/env'
import { VisualEditor, type ElementInfo } from '@/utils/visualEditor'
import {
  CHAT_UPLOAD_ACCEPT,
  collectValidChatUploads,
  getChatUploadHint,
  summarizeUploadedFiles,
} from '@/utils/chatUploads'
import { collectPastedImageFiles } from '@/utils/clipboardUploads'
import { takePendingAppAttachments, takePendingAppImageUrls } from '@/utils/pendingAppAttachments'

import {
  CloudUploadOutlined,
  CopyOutlined,
  SendOutlined,
  ExportOutlined,
  InfoCircleOutlined,
  DownloadOutlined,
  EditOutlined,
  CloseOutlined,
  SwapOutlined,
} from '@ant-design/icons-vue'

const route = useRoute()
const router = useRouter()
const loginUserStore = useLoginUserStore()
const generationStore = useGenerationStore()

// 应用信息
const appInfo = ref<API.AppVO>()
const appId = ref<any>()

// 对话相关
interface MessageBlock {
  type: 'thinking' | 'content' | 'tool'
  text: string
  /** 单段思考/工具详情的展开状态；思考还受全局 allThinkingExpanded 控制 */
  expanded?: boolean
  /** 以下字段仅 tool 块使用 */
  toolName?: string
  status?: string
  detail?: string
  /** 流式阶段用于把 pending 帧与 executed 帧合并为同一块（历史恢复时无此字段） */
  toolId?: string
}

interface ToolFramePayload {
  id?: string
  toolName?: string
  status?: string
  text?: string
  detail?: string
}

interface Message {
  type: 'user' | 'ai'
  content: string
  /** 用户消息挂载的附件（历史来自后端 attachments；实时发送由本地文件构造） */
  attachments?: API.AttachmentVO[]
  loading?: boolean
  /** AI 回复的有序展示分段（思考按轮次紧邻对应正文/工具动作） */
  blocks?: MessageBlock[]
  /** 后端 chat_history 行 id：历史消息才有，用于快照轮询校验归属（实时流不经过轮询） */
  serverId?: string | number
  createTime?: string
}

const messages = ref<Message[]>([])
/** 全局展开/收起所有深度思考段；单段也可独立点击切换 */
const allThinkingExpanded = ref(false)
const hasThinkingBlocks = computed(() =>
  messages.value.some((m) => m.blocks?.some((b) => b.type === 'thinking')),
)

/**
 * 雪花 id 是 18 位十进制正整数，超出 JS 安全整数范围，不能转 Number 比较；
 * 等长时字典序即数值序。
 */
const isAfterId = (id?: string | number, base?: string | number | null): boolean => {
  if (id == null || base == null) return false
  const a = String(id)
  const b = String(base)
  return a.length > b.length || (a.length === b.length && a > b)
}

const toMessageBlocks = (blocks?: API.ChatHistoryBlockVO[]): MessageBlock[] | undefined =>
  blocks?.length
    ? blocks.map((b) => ({
        type: b.type === 'thinking' ? 'thinking' : b.type === 'tool' ? 'tool' : 'content',
        text: b.text || '',
        toolName: b.toolName,
        status: b.status,
        detail: b.detail,
      }))
    : undefined

const appendMessageBlock = (message: Message, type: 'thinking' | 'content', text: string) => {
  if (!text) return
  if (!message.blocks) message.blocks = []
  const last = message.blocks[message.blocks.length - 1]
  if (last && last.type === type) {
    last.text += text
  } else {
    message.blocks.push({ type, text })
  }
}

/**
 * 流式工具帧：同一 tool call id 的 pending 帧与 executed 帧合并为同一个 tool 块；
 * 历史恢复没有 id，每次调用各自成块。
 */
const upsertToolBlock = (message: Message, payload: ToolFramePayload) => {
  if (!message.blocks) message.blocks = []
  const toolId = payload.id ? String(payload.id) : ''
  const existing = toolId
    ? message.blocks.find((b) => b.type === 'tool' && b.toolId === toolId)
    : undefined
  if (existing) {
    if (payload.toolName) existing.toolName = payload.toolName
    if (payload.status) existing.status = payload.status
    if (payload.text) existing.text = payload.text
    if (payload.detail) existing.detail = payload.detail
    return
  }
  message.blocks.push({
    type: 'tool',
    text: payload.text || '',
    toolName: payload.toolName,
    status: payload.status || 'success',
    detail: payload.detail,
    toolId: toolId || undefined,
    expanded: false,
  })
}

const toggleThinkingBlock = (message: Message, block: MessageBlock) => {
  // 全局展开时点击单段，先收起全局再单独控制该段，避免点了没反应
  if (allThinkingExpanded.value) {
    allThinkingExpanded.value = false
    for (const m of messages.value) {
      for (const b of m.blocks ?? []) {
        if (b.type === 'thinking') b.expanded = true
      }
    }
  }
  block.expanded = !block.expanded
}
const userInput = ref('')
const isGenerating = ref(false)
const messagesContainer = ref<HTMLElement>()
const abortController = ref<AbortController | null>(null)

// 对话历史相关
const loadingHistory = ref(false)
const hasMoreHistory = ref(false)
const lastCreateTime = ref<string>()
const historyLoaded = ref(false)
const initialMessageSent = ref(false)

// 预览相关
const previewUrl = ref('')
const previewReady = ref(false)

// 换方案相关：重新出几个设计方向，选定后清空代码从零重做
const regenPlanOpen = ref(false)
const regenPlans = ref<AppPlanItem[]>([])
const regenLoading = ref(false)
// 换方案同样要等模型十几秒，给状态条 + 秒数 + 取消（与首页共用一套文案）
const {
  elapsed: regenElapsed,
  text: regenPhase,
  start: startRegenProgress,
  stop: stopRegenProgress,
} = useStageProgress(PLAN_STAGES)
let regenAbort: AbortController | null = null
const cancelRegenPlan = () => regenAbort?.abort()
/** 已经看过或采用过的方案标题，传给模型避免它又给同一套方向 */
const usedPlanTitles = ref<string[]>([])

// 部署相关
const deploying = ref(false)
const deployModalVisible = ref(false)
const deployUrl = ref('')

// 上传文件相关
const uploadedFiles = ref<File[]>([])

// 附件详情弹窗（点击消息里的附件 chip 时打开）
const attachmentDetailVisible = ref(false)
const attachmentDetailLoading = ref(false)
const attachmentDetail = ref<API.AttachmentDetailVO | null>(null)

const openAttachmentDetail = async (att: API.AttachmentVO) => {
  // 实时发送的附件（本地 File 构造）没有后端 id，无法查详情；仅图片可本地展示
  if (!att.id) {
    if (att.fileType === 'image' && att.url) {
      attachmentDetail.value = { ...att }
      attachmentDetailVisible.value = true
    }
    return
  }
  attachmentDetailLoading.value = true
  attachmentDetailVisible.value = true
  attachmentDetail.value = null
  try {
    const res = await getAttachmentContent({ id: att.id })
    if (res.data.code === 0 && res.data.data) {
      attachmentDetail.value = res.data.data
    } else {
      message.error(res.data.message || '获取附件详情失败')
      attachmentDetailVisible.value = false
    }
  } catch (error) {
    console.error('获取附件详情失败：', error)
    message.error('获取附件详情失败')
    attachmentDetailVisible.value = false
  } finally {
    attachmentDetailLoading.value = false
  }
}

// RAG 知识库开关（从主页传入的 useRag 参数，默认关闭）
const useRag = ref(route.query.useRag === 'true')

// 当前使用的模型：可从主页经 query 传入，聊天过程中可随时切换
const selectedModel = ref<string>(
  route.query.modelName ? String(route.query.modelName) : DEFAULT_MODEL_NAME,
)
const modelOptions = ref<{ label: string; value: string }[]>([])

// 初始化应用ID
appId.value = route.params.id

// 可视化编辑
const visualEditor = new VisualEditor({
  onElementSelected: (elementInfo: ElementInfo) => {
    selectedElementInfo.value = elementInfo
  }
})
const isEditMode = ref(false)
const selectedElementInfo = ref<ElementInfo | null>(null)

// 权限
const isOwner = computed(() => appInfo.value?.userId === loginUserStore.loginUser.id)
const isAdmin = computed(() => loginUserStore.loginUser.userRole === 'admin')

// 应用详情弹窗
const appDetailVisible = ref(false)

// 下载状态
const downloading = ref(false)

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  if (!input.files) {
    return
  }

  const result = collectValidChatUploads(Array.from(input.files), uploadedFiles.value)
  uploadedFiles.value = result.files
  result.errors.forEach((error) => message.error(error))
  input.value = ''
}

const removeFile = (index: number) => {
  uploadedFiles.value.splice(index, 1)
}

const onInputPaste = (event: ClipboardEvent) => {
  const pastedFiles = collectPastedImageFiles(event)
  if (pastedFiles.length === 0) {
    return
  }

  event.preventDefault()
  const result = collectValidChatUploads(pastedFiles, uploadedFiles.value)
  uploadedFiles.value = result.files
  result.errors.forEach((error) => message.error(error))
}

const buildFormData = (messageText: string, files: File[] = [], imageUrls: string[] = []) => {
  const formData = new FormData()
  formData.append('appId', String(appId.value))
  formData.append('message', messageText)
  formData.append('useRag', String(useRag.value))
  formData.append('modelName', selectedModel.value)
  // 方案阶段已上传的图片：直接复用 URL，不再重传文件（只传一次）
  imageUrls.forEach((url) => formData.append('imageUrls', url))
  files.forEach((file) => formData.append('files', file))
  return formData
}

const buildUserMessageContent = (messageText: string, files: File[] = []) => {
  if (files.length === 0) {
    return messageText
  }

  const attachmentSummary = summarizeUploadedFiles(files)
  return `${messageText}\n\n已附带${attachmentSummary}：\n${files.map((file) => `- ${file.name}`).join('\n')}`
}

/** 把本地 File 转成与后端 AttachmentVO 同构的展示数据（仅用于实时发送后的界面展示） */
const filesToAttachmentVOs = (files: File[]): API.AttachmentVO[] =>
  files.map((file) => ({
    fileName: file.name,
    fileType: file.type.startsWith('image/') ? 'image' : 'text',
    mimeType: file.type,
    fileSize: file.size,
  }))

const handleSendMessage = async () => {
  if ((!userInput.value.trim() && uploadedFiles.value.length === 0) || isGenerating.value) {
    return
  }
  // 新轮次开始前停掉旧的快照轮询，避免它把上一轮检查点写进本轮占位气泡
  stopSnapshotPolling()

  const filesToSend = [...uploadedFiles.value]
  let nextMessage = userInput.value.trim() || '(上传了参考文件)'

  if (selectedElementInfo.value) {
    let elementContext = `\n\n选中元素信息：`
    if (selectedElementInfo.value.pagePath) {
      elementContext += `\n- 页面路径: ${selectedElementInfo.value.pagePath}`
    }
    elementContext += `\n- 标签: ${selectedElementInfo.value.tagName.toLowerCase()}\n- 选择器: ${selectedElementInfo.value.selector}`
    if (selectedElementInfo.value.textContent) {
      elementContext += `\n- 当前内容: ${selectedElementInfo.value.textContent.substring(0, 100)}`
    }
    nextMessage += elementContext
  }

  const formData = buildFormData(nextMessage, filesToSend)
  userInput.value = ''
  uploadedFiles.value = []

  messages.value.push({
    type: 'user',
    content: buildUserMessageContent(nextMessage, filesToSend),
    attachments: filesToSend.length > 0 ? filesToAttachmentVOs(filesToSend) : undefined,
  })

  if (selectedElementInfo.value) {
    clearSelectedElement()
    if (isEditMode.value) {
      toggleEditMode()
    }
  }

  const aiMessageIndex = messages.value.length
  messages.value.push({
    type: 'ai',
    content: '',
    loading: true,
    // 深度思考分段默认收起，用户想看点「展开」
    blocks: [],
  })

  await nextTick()
  scrollToBottom()

  isGenerating.value = true
  await generateCode(formData, aiMessageIndex)
}

// 发送初始消息
const sendInitialMessage = async (
  prompt: string,
  files: File[] = [],
  displayContent?: string,
  imageUrls: string[] = [],
) => {
  // 新轮次开始前停掉旧的快照轮询，避免它把上一轮检查点写进本轮占位气泡
  stopSnapshotPolling()
  // 添加用户消息（displayContent 只影响界面上显示什么，发给后端和入库的仍是 prompt）
  messages.value.push({
    type: 'user',
    content: displayContent || buildUserMessageContent(prompt, files),
    attachments:
      files.length > 0 || imageUrls.length > 0
        ? [
            ...imageUrls.map((url) => ({ fileType: 'image', url } as API.AttachmentVO)),
            ...filesToAttachmentVOs(files),
          ]
        : undefined,
  })

  // 添加AI消息占位符
  const aiMessageIndex = messages.value.length
  messages.value.push({
    type: 'ai',
    content: '',
    loading: true,
    // 深度思考分段默认收起，用户想看点「展开」
    blocks: [],
  })

  await nextTick()
  scrollToBottom()

  // 构建 FormData（imageUrls 为方案阶段已上传、复用的图片）
  const formData = buildFormData(prompt, files, imageUrls)

  // 开始生成
  isGenerating.value = true
  await generateCode(formData, aiMessageIndex)
}

// ===================== 换方案 =====================

/** 从 initPrompt 里切掉方案后缀，还原成用户最初的需求 */
const extractBasePrompt = (raw?: string) => {
  if (!raw) {
    return ''
  }
  const index = raw.search(/【(已选设计方案|补充设计要求)】/)
  return (index > 0 ? raw.slice(0, index) : raw).trim()
}

/** 从文本里取出【已选设计方案】后面的标题 */
const extractPlanTitle = (raw?: string) => {
  const matched = raw?.match(/【已选设计方案】([^（(\n]+)/)
  return matched ? matched[1].trim() : ''
}

/**
 * 汇总「已经看过 / 已经采用过」的设计方向。
 *
 * 传标题 + 结构描述（布局、设计意图），而不是只传标题：
 * 模型只拿到「卡片门户式」时不知道要避开的是哪种结构，很可能换个名字给出同一套布局。
 * 结构描述直接取自消息里的方案后缀，格式和 onRegenPlanConfirm 拼给模型的一致。
 *
 * 来源三处：内存里刚选过的标题、app.initPrompt 里的首个方案、当前会话所有 user 消息。
 * 刷新页面后内存清空，后两处仍能重建，不必新增字段。
 */
const collectUsedPlanTitles = () => {
  // 用 Set 去重：同一个方向可能同时出现在 initPrompt 和历史消息里
  const entries = new Set<string>(usedPlanTitles.value)
  const fromInitPrompt = extractPlanTitle(appInfo.value?.initPrompt)
  if (fromInitPrompt) {
    entries.add(fromInitPrompt)
  }
  for (const item of messages.value) {
    if (item.type !== 'user') {
      continue
    }
    // 【已选设计方案】标题（风格）\n布局：xxx\n设计意图：xxx
    for (const part of item.content.split('【已选设计方案】').slice(1)) {
      const entry = summarizePlanEntry(part)
      if (entry) {
        entries.add(entry)
      }
    }
    // 换方案时界面上只显示「换个方案：标题（风格）」，没有结构信息
    for (const part of item.content.split('换个方案：').slice(1)) {
      const title = part.split(/[（(\n]/)[0].trim()
      if (title) {
        entries.add(title)
      }
    }
  }
  // 只带最近 8 个，太多会挤占 prompt 且让模型混乱
  return Array.from(entries).filter(Boolean).slice(-8)
}

/**
 * 把一段方案文本压缩成「标题（布局：xx；意图：xx）」。
 * 提取不到布局/意图时退化为纯标题，后端仍可用。
 */
const summarizePlanEntry = (part: string) => {
  // 标题到第一个（或换行为止；其余字段按行解析
  const title = part.split(/[（(\n]/)[0].trim()
  if (!title) {
    return ''
  }
  const layout = part.match(/布局：([^\n]+)/)?.[1]?.trim()
  const desc = part.match(/设计意图：([^\n]+)/)?.[1]?.trim()
  const details = [
    layout ? `布局：${layout}` : '',
    desc ? `意图：${desc}` : '',
  ].filter(Boolean).join('；')
  return details ? `${title}（${details}）` : title
}

// 打开「换个方案」：先让 AI 给几个和现有方向不同的选择
const startChangePlan = async () => {
  const basePrompt = extractBasePrompt(appInfo.value?.initPrompt)
  if (!basePrompt) {
    message.warning('找不到最初的描述，无法换方案')
    return
  }

  regenLoading.value = true
  startRegenProgress()
  regenAbort = new AbortController()
  try {
    const res = await generateAppPlan(
      {
        initPrompt: basePrompt,
        // 带上 appId：后端据此取回首条 user 消息的附件（参考图 + 文档），
        // 否则提示词里「根据我上传的文档和图片配色」就是悬空引用，模型看不到任何参考
        appId: appId.value,
        excludeTitles: collectUsedPlanTitles(),
      },
      { signal: regenAbort.signal, timeout: PLAN_TIMEOUT_MS },
    )
    const data = res.data?.data
    const plans = Array.isArray(data?.plans) ? data.plans : []
    if (res.data?.code !== 0 || plans.length === 0) {
      message.warning(data?.hint || '这次没能给出新方案，稍后再试试')
      return
    }
    regenPlans.value = plans
    regenPlanOpen.value = true
  } catch (error) {
    if (axios.isCancel(error)) {
      message.info('已取消换方案')
      return
    }
    console.error('换方案失败：', error)
    message.error(
      (error as { code?: string })?.code === 'ECONNABORTED'
        ? '生成新方案超时，请稍后再试'
        : '获取新方案失败，请稍后再试',
    )
  } finally {
    stopRegenProgress()
    regenLoading.value = false
    regenAbort = null
  }
}

// 选定新方案：二次确认 → 清空生成目录 → 带着新方向重新生成
const onRegenPlanConfirm = ({ plan, custom }: { plan: AppPlanItem | null; custom: string }) => {
  regenPlanOpen.value = false
  const basePrompt = extractBasePrompt(appInfo.value?.initPrompt)
  const planText = plan
    ? `【已选设计方案】${plan.title}（${plan.style}）\n布局：${plan.layout}\n设计意图：${plan.desc}\n\n请严格按上述方案实现，不要自行改变整体布局结构。`
    : `【补充设计要求】${custom}`

  const newPrompt = [
    '【换个方案重新生成】请按下面的新设计方案从零开始重新实现，不要沿用当前代码的任何结构、命名和样式。',
    `【原始需求】\n${basePrompt}`,
    planText,
  ].join('\n\n')

  Modal.confirm({
    title: '确认换个方案重做？',
    content:
      '会清空这个应用当前已生成的代码文件和历史对话（保留最初的需求描述与首轮参考附件），然后按新方案重新生成。已部署的线上版本不受影响，需要重新部署才会更新。',
    okText: '清空并重新生成',
    okType: 'danger',
    cancelText: '再想想',
    onOk: async () => {
      try {
        await restartGeneration(appId.value)
        // 后端已清空历史对话，前端同步清掉旧气泡，避免旧方案的正文与失败标记残留
        messages.value = []
        stopSnapshotPolling()
      } catch (error) {
        console.error('清空换方案资源失败：', error)
        message.error('清空代码失败，已取消换方案')
        return
      }
      if (plan?.title) {
        // 存「标题（布局：xx；意图：xx）」而不是纯标题：下次换方案时模型需要知道
        // 这个方向的结构是什么，才可能真正避开，而不是换个名字给同一套布局
        const entry = summarizePlanEntry(`【已选设计方案】${plan.title}（${plan.style}）\n布局：${plan.layout}`)
        const titleOnly = plan.title
        const duplicated = usedPlanTitles.value.some(
          (t) => t === titleOnly || t.startsWith(`${titleOnly}（`) || t === entry,
        )
        if (!duplicated) {
          usedPlanTitles.value = [...usedPlanTitles.value, entry]
        }
      }
      // 界面上只显示一句人话，实际发给模型的仍是完整 prompt
      const display = plan
        ? `换个方案：${plan.title}（${plan.style}）`
        : `换个方案：${custom}`
      // 🔴 这里不能 await：sendInitialMessage 内部会等 generateCode 读完整个 SSE 流
      //（几十秒到几分钟），而 Modal.confirm 要等 onOk 的 Promise 落定才关闭，
      // 一旦 await 就会让确认框一直挂到生成结束。清空目录成功后立刻放行，让弹窗关掉。
      sendInitialMessage(newPrompt, [], display).catch((error) => {
        console.error('换方案重新生成失败：', error)
      })
    },
  })
}

const onRegenPlanCancel = () => {
  regenPlanOpen.value = false
}

// 发送消息
const sendMessage = async () => {
  await handleSendMessage()
}

// 生成代码 - 使用 fetch POST 流式读取
const generateCode = async (formData: FormData, aiMessageIndex: number) => {
  const baseURL = request.defaults.baseURL || API_BASE_URL
  const url = `${baseURL}/app/chat/gen/code`
  let streamCompleted = false

  // 登记到全局 store（侧栏作品名旁的旋转标记靠它），并开始轮询异步生成的应用名。
  // 不用 watch(isGenerating)：那条链路依赖实例存活顺序，实例被 keep-alive 缓存后容易漏触发。
  if (appId.value) {
    generationStore.start(String(appId.value), appInfo.value?.appName)
    startAppNamePolling()
  }

  // 记录本轮开始前的最新消息 id：补拉检查点时只认 id 大于它的 AI 消息，
  // 避免流建立前就失败、本轮没写出 AI 行时误把上一轮的旧内容覆盖到本轮气泡上。
  let roundBaseId: string | null = null
  if (appId.value) {
    try {
      const baseRes = await listAppChatHistory({ appId: appId.value as any, pageSize: 1 })
      if (baseRes.data.code === 0) {
        const newest = baseRes.data.data?.records?.[0]
        if (newest?.id != null) roundBaseId = String(newest.id)
      }
    } catch { /* 取不到基准 id 时补拉将不覆盖，安全优先 */ }
  }

  abortController.value = new AbortController()

  try {
    const response = await fetch(url, {
      method: 'POST',
      body: formData,
      credentials: 'include',
      signal: abortController.value.signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      let errMsg = "请求失败: " + response.status
      try {
        const errJson = JSON.parse(errorText)
        if (errJson.message) errMsg = errJson.message
      } catch { /* ignore */ }
      throw new Error(errMsg)
    }

    const reader = response.body!.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''
    let buffer = ''
    // 模型侧失败原因：后端发 error 帧时记录，流正常结束后据此给出准确文案。
    // 与 catch 里的 network error 区分——后者说明连接断了，原因不可知。
    let modelErrorReason = ''
    // 正文与展示分段同步追加：content 仍是纯展示正文，供检查点比对/目录/错误提示复用
    const appendContent = (text: string) => {
      if (!text) return
      fullContent += text
      const msg = messages.value[aiMessageIndex]
      msg.content = fullContent
      appendMessageBlock(msg, 'content', text)
      msg.loading = false
      autoScrollIfNearBottom()
    }

    while (true) {
      const { done, value } = await reader.read()
      if (done) {
        break
      }

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (streamCompleted) return

        if (line.startsWith('data:')) {
          const data = line.slice(5).trim()
          if (!data) continue

          try {
            // 检查是否是 event: done
            if (data === '[DONE]') {
              streamCompleted = true
              isGenerating.value = false

              setTimeout(async () => {
                await fetchAppInfo()
                refreshUserInfo()
                updatePreview()
              }, 1000)
              return
            }

            const parsed = JSON.parse(data)
            // 检查是否是业务错误
            if (parsed.error) {
              isGenerating.value = false
              handleError(new Error(parsed.message || "业务错误"), aiMessageIndex)
              // 业务错误同样是「后端已停止」，补拉一次已落库的检查点内容再收尾
              await reloadCheckpointContent(aiMessageIndex, roundBaseId)
              stopSnapshotPolling()
              return
            }
            const content = parsed.d

            // 拼接内容
            if (content !== undefined && content !== null) {
              // 尝试解析内部 JSON（VUE_PROJECT 格式）
              try {
                const inner = JSON.parse(content)
                // 当 content 是纯数字/字符串时，JSON.parse 会得到基本类型而非对象
                // 此时 inner.type 为 undefined，需要回退到纯文本拼接
                if (typeof inner !== 'object' || inner === null) {
                  appendContent(content)
                } else if (inner.type === 'thinking') {
                  // 推理过程：按到达顺序开新段，不混入回答正文
                  appendMessageBlock(messages.value[aiMessageIndex], 'thinking', inner.data || '')
                  messages.value[aiMessageIndex].loading = false
                } else if (inner.type === 'tool') {
                  // 工具调用结构化帧：pending / executed 按 id 合并为同一个 tool 块；
                  // 完成态的摘要计入 content，与后端 chatHistoryStringBuilder 口径一致
                  upsertToolBlock(messages.value[aiMessageIndex], inner as ToolFramePayload)
                  if (inner.status !== 'pending' && inner.text) {
                    fullContent += `\n\n${inner.text}\n\n`
                    messages.value[aiMessageIndex].content = fullContent
                  }
                  messages.value[aiMessageIndex].loading = false
                  autoScrollIfNearBottom()
                } else if (inner.type === 'error') {
                  // 模型侧失败帧：说明连接是好的，是模型（限流/超时/上游 5xx）失败。
                  // 与服务端 promise 的 "network error" 区分开，文案才能准确。
                  modelErrorReason = inner.data || '模型服务暂时不可用'
                  isGenerating.value = false
                  messages.value[aiMessageIndex].loading = false
                } else if (inner.type === 'ai_response' || inner.type === 'tool_request' || inner.type === 'tool_executed') {
                  appendContent(inner.data || '')
                }
              } catch {
                // HTML/MULTI_FILE 类型：直接拼接纯文本
                appendContent(content)
              }
            }
          } catch {
            // SSE event line (not JSON data)
            if (data.startsWith('event: done') || data === 'done') {
              streamCompleted = true
              isGenerating.value = false
              setTimeout(async () => {
                await fetchAppInfo()
                refreshUserInfo()
                updatePreview()
              }, 1000)
              return
            }
          }
        } else if (line.startsWith('event:')) {
          const eventType = line.slice(6).trim()
          if (eventType === 'done') {
            streamCompleted = true
            isGenerating.value = false
            setTimeout(async () => {
              await fetchAppInfo()
              updatePreview()
            }, 1000)
            return
          }
        } else if (line.startsWith('id:') || line.startsWith('retry:')) {
          continue
        }
      }
    }

    // 流正常结束
    if (!streamCompleted) {
      streamCompleted = true
      isGenerating.value = false
      if (modelErrorReason) {
        // 收到过 error 帧：连接是好的，失败发生在模型侧，用后端给的原因
        handleModelError(modelErrorReason, aiMessageIndex)
        await reloadCheckpointContent(aiMessageIndex, roundBaseId)
        stopSnapshotPolling()
      }
      setTimeout(async () => {
        await fetchAppInfo()
        updatePreview()
      }, 1000)
    }
  } catch (error: any) {
    if (error.name === 'AbortError') {
      messages.value[aiMessageIndex].content += '\n\n--- 已中断 ---'
      messages.value[aiMessageIndex].loading = false
      isGenerating.value = false
      abortController.value = null
      return
    }
    console.error('流式请求失败:', error)
    handleError(error, aiMessageIndex)
    // 前端已渲染的可能比后端检查点少（断在两次 chunk 之间），补拉一次已落库内容
    await reloadCheckpointContent(aiMessageIndex, roundBaseId)
    // 后端已停止推送，快照轮询继续跑没有意义，且会在错误文案上反复覆盖
    stopSnapshotPolling()
  } finally {
    // 正常结束 / 报错 / 中断都会走到；组件被 keep-alive 淘汰后这段闭包仍会执行，
    // 不会在侧边栏留下"永远在生成"的僵尸项
    generationStore.finish(appId.value)
    stopAppNamePolling()
    // 流已经结束（无论成败），快照轮询再跑只会用旧数据反复覆盖当前内容
    stopSnapshotPolling()
  }
}

// 停止生成
const stopGeneration = async () => {
  if (abortController.value) {
    abortController.value.abort()
  }
  if (appId.value) {
    try {
      await cancelAppGeneration({ appId: String(appId.value) })
    } catch (error) {
      console.error('取消生成失败：', error)
    }
  }
  refreshUserInfo()
  isGenerating.value = false
}

/** 中断提示的固定开头，用于把它和正文区分开，便于后续拉取检查点时保留提示 */
const ERROR_NOTICE_MARK = '\n\n> ⚠ 生成中断：'

// 错误处理函数
//
// 关键：这里**追加**错误提示，而不是覆盖已生成的内容。
// 后端在模型异常/连接断开时会把「已生成的部分」落库（JsonMessageStreamHandler 的
// doOnError/doOnCancel），因此前端这段已渲染的代码是真实产物，不该被一行错误提示抹掉。
// 覆盖掉会让用户误以为什么都没生成，且再也找不回来（除非手动刷新页面）。
//
// 注意：这个函数是同步的，不做 await；拉取检查点内容由调用方随后异步补做。
const handleError = (error: unknown, aiMessageIndex: number) => {
  const msg = error instanceof Error ? error.message : '生成失败，请重试'
  console.error('生成代码失败：', msg)

  const current = messages.value[aiMessageIndex]?.content || ''
  if (current) {
    // 已有内容：保留并在末尾追加中断说明
    const notice = `${ERROR_NOTICE_MARK}${msg}\n> 已生成的内容在上面，可刷新页面从断点继续。`
    messages.value[aiMessageIndex].content = `${current}${notice}`
    appendMessageBlock(messages.value[aiMessageIndex], 'content', notice)
  } else {
    // 一个字都没生成出来（例如首包就失败），此时没有内容可保留
    messages.value[aiMessageIndex].content = '抱歉，' + msg
  }
  messages.value[aiMessageIndex].loading = false
  message.error(msg)
  isGenerating.value = false
}

/** 模型侧失败提示的固定开头，与网络中断提示区分开 */
const MODEL_ERROR_MARK = '\n\n> ⚠ 模型调用失败：'

/**
 * 后端落库时自己追加的收尾标记（见 JsonMessageStreamHandler 的 INTERRUPT_MARKER /
 * ERROR_MARKER）。服务端文本里已带这些标记时，它就是权威版本，直接采用，
 * 不再额外拼接前端的提示，避免出现两条重复的失败说明。
 */
const SERVER_MARKERS = ['\n\n> ⏹ 本次生成已中断。', '\n\n> ⚠ 本次生成失败：']

/**
 * 模型侧失败（连接正常，收到后端 error 帧）。
 *
 * 与 handleError 分开是因为文案要不同：这里能确定原因（限流/超时/鉴权），
 * 而 handleError 处理的是网络断开，原因不可知。
 */
const handleModelError = (reason: string, aiMessageIndex: number) => {
  const current = messages.value[aiMessageIndex]?.content || ''
  if (current) {
    const notice = `${MODEL_ERROR_MARK}${reason}\n> 已生成的内容在上面，可稍后重试或刷新页面继续。`
    messages.value[aiMessageIndex].content = `${current}${notice}`
    appendMessageBlock(messages.value[aiMessageIndex], 'content', notice)
  } else {
    messages.value[aiMessageIndex].content = `抱歉，${reason}`
  }
  messages.value[aiMessageIndex].loading = false
  message.error(reason)
  isGenerating.value = false
}

/**
 * 流中断后从后端拉一次已落库的检查点内容，覆盖到当前 AI 消息的正文部分。
 *
 * 后端每 1.5 秒把已生成文本写进 chat_history，且异常/取消时还会补一次落库，
 * 因此这里能拿到的通常比前端本地已渲染的更多（前端可能正好在两次 chunk 之间断掉）。
 * 比对长度前必须先剥离本地已追加的中断/失败提示：否则「正文 + 提示」永远比服务端正文长，
 * 结果就是永远不采用，补拉形同虚设。采用时把提示拼回去，保留"这次失败了"的感知。
 * 拉取失败只记日志，不影响用户已看到的内容。
 */
const reloadCheckpointContent = async (aiMessageIndex: number, roundBaseId: string | null = null) => {
  const id = appId.value ? String(appId.value) : ''
  // 没有本轮基准 id 时宁可不覆盖，避免把上一轮内容拉回本轮气泡
  if (!id || roundBaseId == null) return
  try {
    const res = await listAppChatHistory({ appId: id as any, pageSize: 10 })
    const records = res.data.data?.records
    if (res.data.code !== 0 || !records || records.length === 0) return
    // 只认本轮开始后写入的 AI 消息：流建立前失败时本轮可能没有 AI 行，
    // 此时绝不采用上一轮的记录（否则会把旧正文与旧失败标记整段覆盖过来）。
    // records 已经按 createTime/id 降序（最新在前），直接 find 命中的就是最新满足条件的一条
    const lastAi = records.find(
      (r) => r.messageType === 'ai' && isAfterId(r.id, roundBaseId),
    )
    if (!lastAi) return
    const msg = messages.value[aiMessageIndex]
    if (!msg) return
    const serverText = lastAi.text || ''
    const serverBlocks = toMessageBlocks(lastAi.blocks)
    const current = msg.content || ''
    // 服务端已带收尾标记 → 它是权威版本（含分段），直接采用（省去拼提示）
    if (SERVER_MARKERS.some((marker) => serverText.includes(marker))) {
      msg.content = serverText
      if (serverBlocks) msg.blocks = serverBlocks
      else delete msg.blocks
      return
    }
    // 本地内容可能已经拼接了中断/失败提示，比对长度时要切掉
    const cutIndex = Math.max(
      current.indexOf(ERROR_NOTICE_MARK),
      current.indexOf(MODEL_ERROR_MARK),
    )
    const localBody = cutIndex >= 0 ? current.slice(0, cutIndex) : current
    const notice = cutIndex >= 0 ? current.slice(cutIndex) : ''
    if (serverText.length > localBody.length) {
      msg.content = serverText + notice
      if (serverBlocks) {
        msg.blocks = notice
          ? [...serverBlocks, { type: 'content', text: notice }]
          : serverBlocks
      }
    }
  } catch (e) {
    console.warn('拉取检查点内容失败：', e)
  }
}

// 获取应用信息
const fetchAppInfo = async () => {
  const id = route.params.id as string
  if (!id) {
    message.error('应用ID不存在')
    return
  }

  appId.value = id

  try {
    const res = await getAppVoById({ id })
    if (res.data.code === 0 && res.data.data) {
      appInfo.value = res.data.data

      if (route.query.view) {
        // 查看已有对话 → 加载聊天历史
        await loadInitialHistory(id)
      } else if (appInfo.value.initPrompt && !initialMessageSent.value) {
        // 回退回来先检查是否已有对话历史，有则加载不重新生成
        const historyRes = await listAppChatHistory({ appId: id as any, pageSize: 1 })
        if ((historyRes.data.data?.records?.length ?? 0) > 0) {
          await loadInitialHistory(id)
        } else {
          // 真正的新应用才发送初始消息
          initialMessageSent.value = true
          const pendingFiles = takePendingAppAttachments(id)
          const pendingImageUrls = takePendingAppImageUrls(id)
          await sendInitialMessage(appInfo.value.initPrompt, pendingFiles, undefined, pendingImageUrls)
        }
      }
    } else {
      message.error('获取应用信息失败：' + res.data.message)
    }
  } catch (error) {
    console.error('获取应用信息失败：', error)
    message.error('获取应用信息失败')
  }
}

// 加载初始聊天历史
// 后端生成过程中每隔 1.5 秒会写一次"检查点"，内容末尾带「生成中…」。
// 刷新后拿到的是这种快照，这里轻量轮询把它刷新成最新内容，直到标记消失。
const STREAMING_HINT = '生成中…'
let snapshotTimer: ReturnType<typeof setInterval> | null = null

const stopSnapshotPolling = () => {
  if (snapshotTimer) {
    clearInterval(snapshotTimer)
    snapshotTimer = null
  }
}

const refreshStreamingSnapshot = async () => {
  const id = appId.value ? String(appId.value) : ''
  if (!id) return
  try {
    const res = await listAppChatHistory({ appId: id as any, pageSize: 10 })
    const records = res.data.data?.records
    if (res.data.code !== 0 || !records || records.length === 0) return
    // 后端按 createTime/id 降序返回（最新在前），第一条 AI 才是最新检查点
    const lastAi = records.find((r) => r.messageType === 'ai')
    if (!lastAi) return
    const index = messages.value.map((m) => m.type).lastIndexOf('ai')
    if (index < 0) return
    const current = messages.value[index]
    // 归属校验：只有当前气泡仍是「生成中」快照、且就是服务端这一条记录时才允许覆盖；
    // 用户已发起新一轮（新占位消息没有 serverId / 不带快照标记）时直接停轮询，避免旧内容串到新气泡
    if (!current.serverId || String(current.serverId) !== String(lastAi.id)) {
      stopSnapshotPolling()
      return
    }
    if (!current.content?.includes(STREAMING_HINT)) {
      stopSnapshotPolling()
      return
    }
    const content = lastAi.text || ''
    const blocks = toMessageBlocks(lastAi.blocks)
    current.content = content
    if (blocks) current.blocks = blocks
    else delete current.blocks
    if (!content.includes(STREAMING_HINT)) {
      stopSnapshotPolling()
    }
    await nextTick()
    autoScrollIfNearBottom()
  } catch {
    /* 轮询失败不打扰用户 */
  }
}

const startSnapshotPollingIfNeeded = () => {
  // 正在生成时不需要快照轮询；新消息占位（空内容）也不会带「生成中」标记，不会启动
  if (isGenerating.value) return
  const lastAi = [...messages.value].reverse().find((m) => m.type === 'ai')
  if (!lastAi || !lastAi.content?.includes(STREAMING_HINT)) return
  stopSnapshotPolling()
  snapshotTimer = setInterval(refreshStreamingSnapshot, 3000)
}

const loadInitialHistory = async (appIdStr: string) => {
  try {
    const res = await listAppChatHistory({ appId: appIdStr as any, pageSize: 50 })
    if (res.data.code === 0 && res.data.data) {
      const records = res.data.data.records
      if (records && records.length > 0) {
        const reversed = [...records].reverse()
        const historyMessages: Message[] = reversed
          .filter((r) => r.messageType === 'user' || r.messageType === 'ai')
          .map((r) => ({
            type: r.messageType === 'ai' ? 'ai' : 'user',
            content: r.text || '',
            blocks: toMessageBlocks(r.blocks),
            serverId: r.id,
            attachments: r.attachments,
            createTime: r.createTime,
          }))
        messages.value = historyMessages
        lastCreateTime.value = records[records.length - 1]?.createTime
      }
      hasMoreHistory.value = !!(res.data.data.totalRow && res.data.data.totalRow > (records?.length || 0))
      updatePreview()
      await nextTick()
      scrollToBottom()
      // 历史里最后一条是"生成中"的快照时，继续轮询跟踪进度
      startSnapshotPollingIfNeeded()
    }
  } catch (error) {
    console.error('加载聊天历史失败：', error)
  }
}

// 加载更多历史消息（向上翻页）
const loadMoreHistory = async () => {
  if (loadingHistory.value || !hasMoreHistory.value) return
  loadingHistory.value = true
  try {
    const res = await listAppChatHistory({
      appId: appId.value as any,
      pageSize: 20,
      lastCreateTime: lastCreateTime.value,
    })
    if (res.data.code === 0 && res.data.data) {
      const records = res.data.data.records
      if (records && records.length > 0) {
        const oldMessages: Message[] = records
          .filter((r) => r.messageType === 'user' || r.messageType === 'ai')
          .map((r) => ({
            type: r.messageType === 'ai' ? 'ai' : 'user',
            content: r.text || '',
            blocks: toMessageBlocks(r.blocks),
            serverId: r.id,
            attachments: r.attachments,
            createTime: r.createTime,
          }))
        messages.value = [...oldMessages.reverse(), ...messages.value]
        lastCreateTime.value = records[records.length - 1]?.createTime
      }
      hasMoreHistory.value = records != null && records.length >= 20
    }
  } catch (error) {
    console.error('加载更多历史消息失败：', error)
  } finally {
    loadingHistory.value = false
  }
}

// 刷新用户信息（用于更新剩余额度）
const refreshUserInfo = async () => {
  try {
    const res = await getLoginUser()
    if (res.data.code === 0 && res.data.data) {
      loginUserStore.setLoginUser(res.data.data)
    }
  } catch { /* ignore */ }
}

// 更新预览
const updatePreview = () => {
  if (appId.value) {
    const codeGenType = appInfo.value?.codeGenType || CodeGenTypeEnum.HTML
    const newPreviewUrl = getStaticPreviewUrl(codeGenType, appId.value)
    previewUrl.value = newPreviewUrl
    previewReady.value = true
  }
}

// 滚动到底部
const scrollToBottom = () => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    showScrollDown.value = false
  }
}

// 用户是否在底部附近（100px 阈值）
const isNearBottom = () => {
  const el = messagesContainer.value
  if (!el) return true
  return el.scrollHeight - el.scrollTop - el.clientHeight < 100
}

// 是否显示"滚动到底部"按钮
const showScrollDown = ref(false)
// 是否显示"回到顶部"按钮（往下翻过一屏才出现，避免和底部按钮同时挤在一起）
const showScrollTop = ref(false)
const outlineOpen = ref(false)

// 会话目录：每轮用户提问作为一条，点击跳到对应的那轮
const chatOutline = computed(() =>
  messages.value
    .map((message, index) => ({ message, index }))
    .filter(({ message }) => message.type === 'user' && message.content?.trim())
    .map(({ message, index }, order) => ({
      index,
      round: order + 1,
      label: message.content.replace(/\s+/g, ' ').trim().slice(0, 40),
    })),
)

// 消息区域滚动事件
const onMessagesScroll = () => {
  const el = messagesContainer.value
  showScrollDown.value = !isNearBottom()
  showScrollTop.value = !!el && el.scrollTop > 240
}

// 回到顶部
const scrollToTop = () => {
  messagesContainer.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

// 跳到某一轮：用相对位移而不是 scrollIntoView，避免连带把整个页面滚走
const jumpToMessage = (index: number) => {
  outlineOpen.value = false
  const container = messagesContainer.value
  const target = container?.querySelector<HTMLElement>(`#msg-${index}`)
  if (!container || !target) return
  const delta = target.getBoundingClientRect().top - container.getBoundingClientRect().top
  container.scrollTo({ top: container.scrollTop + delta - 12, behavior: 'smooth' })
  // 短暂高亮，帮助确认跳到了哪一轮
  target.classList.add('is-jump-highlight')
  window.setTimeout(() => target.classList.remove('is-jump-highlight'), 1200)
}

// 改良版：只有用户在底部时才自动滚动（使用 nextTick 确保 DOM 已更新）
const autoScrollIfNearBottom = () => {
  if (isNearBottom()) {
    nextTick(() => {
      scrollToBottom()
    })
  }
}

// 下载代码
const downloadCode = async () => {
  if (!appId.value) {
    message.error('应用ID不存在')
    return
  }
  downloading.value = true
  try {
    const API_BASE_URL = request.defaults.baseURL || ''
    const url = `${API_BASE_URL}/app/download/${appId.value}`
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(`下载失败: ${response.status}`)
    }
    // 获取文件名
    const contentDisposition = response.headers.get('Content-Disposition')
    const fileName = contentDisposition?.match(/filename="(.+)"/)?.[1] || `app-${appId.value}.zip`
    // 下载文件
    const blob = await response.blob()
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    link.click()
    // 清理
    URL.revokeObjectURL(downloadUrl)
    message.success('代码下载成功')
  } catch (error) {
    console.error('下载失败：', error)
    message.error('下载失败，请重试')
  } finally {
    downloading.value = false
  }
}

// 部署应用
const deployApp = async () => {
  if (!appId.value) {
    message.error('应用ID不存在')
    return
  }

  deploying.value = true
  try {
    const res = await deployAppApi({
      appId: String(appId.value),
    })

    if (res.data.code === 0 && res.data.data) {
      deployUrl.value = res.data.data
      deployModalVisible.value = true
      message.success('部署成功')
    } else {
      message.error('部署失败：' + res.data.message)
    }
  } catch (error) {
    console.error('部署失败：', error)
    message.error('部署失败，请重试')
  } finally {
    deploying.value = false
  }
}

// 复制部署地址
const copyDeployUrl = async () => {
  const url = appInfo.value?.deployUrl
  if (!url) return
  try {
    await navigator.clipboard.writeText(url)
    message.success('部署地址已复制')
  } catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      message.success('部署地址已复制')
    } catch {
      message.error('复制失败')
    }
  }
}

// 在新窗口打开预览
const openInNewTab = () => {
  if (previewUrl.value) {
    window.open(previewUrl.value, '_blank')
  }
}

// 打开部署的网站
const openDeployedSite = () => {
  if (deployUrl.value) {
    window.open(deployUrl.value, '_blank')
  }
}

// iframe加载完成
const onIframeLoad = () => {
  previewReady.value = true
  const iframe = document.querySelector('.preview-iframe') as HTMLIFrameElement
  if (iframe) {
    visualEditor.init(iframe)
    visualEditor.onIframeLoad()
  }
}

// 显示应用详情
const showAppDetail = () => {
  appDetailVisible.value = true
}

// 编辑应用
const editApp = () => {
  if (appInfo.value?.id) {
    router.push(`/app/edit/${appInfo.value.id}`)
  }
}

// 删除应用
const deleteApp = async () => {
  if (!appInfo.value?.id) return

  try {
    const res = await deleteAppApi({ id: appInfo.value.id })
    if (res.data.code === 0) {
      message.success('删除成功')
      appDetailVisible.value = false
      router.push('/')
    } else {
      message.error('删除失败：' + res.data.message)
    }
  } catch (error) {
    console.error('删除失败：', error)
    message.error('删除失败')
  }
}

// 可视化编辑相关函数
const toggleEditMode = () => {
  // 检查 iframe 是否已经加载
  const iframe = document.querySelector('.preview-iframe') as HTMLIFrameElement
  if (!iframe) {
    message.warning('请等待页面加载完成')
    return
  }
  // 确保 visualEditor 已初始化
  if (!previewReady.value) {
    message.warning('请等待页面加载完成')
    return
  }
  const newEditMode = visualEditor.toggleEditMode()
  isEditMode.value = newEditMode
}

const clearSelectedElement = () => {
  selectedElementInfo.value = null
  visualEditor.clearSelection()
}

const getInputPlaceholder = () => {
  if (selectedElementInfo.value) {
    return `正在编辑 ${selectedElementInfo.value.tagName.toLowerCase()} 元素，描述您想要的修改...`
  }
  return getChatUploadHint('请描述你想生成的网站，也可以搭配图片或文本文件')
}

// 具名函数才能在卸载时移除。写成内联匿名函数的话，
// 每切换一次应用（组件按 path 重建）就会多一个监听器，
// 旧实例还会继续处理新 iframe 的消息，导致元素选中回调重复触发。
const onWindowMessage = (event: MessageEvent) => {
  visualEditor.handleIframeMessage(event)
}

// 页面加载时获取应用信息
onMounted(() => {
  fetchAppInfo()

  // 加载可选模型列表；主页未指定模型时使用默认模型
  loadModelOptions().then((options) => {
    modelOptions.value = options
    if (!route.query.modelName) {
      selectedModel.value = pickDefaultModelName(options)
    }
  })

  // 监听 iframe 消息
  window.addEventListener('message', onWindowMessage)
})

// 应用名是"创建后异步生成"的（后端虚拟线程调模型取名再回填），前端不会收到通知。
// 生成期间短暂轮询，把侧边栏"正在生成"里显示的首句占位名换成正式名称。
//
// 必须自停：原来只在流结束后 stop，一旦流没收尾（异常分支 / 实例被 keep-alive 驱逐），
// 5 秒一次的 getAppVoById 会永久跑下去，每次渲染都刷一遍应用详情接口。
// 另外轮询只关心名字：名字一旦与占位名不同（说明已经回填），或超过最大轮询时长，立刻停。
let appNameTimer: ReturnType<typeof setInterval> | null = null
let appNamePollStartAt = 0
/** 开始轮询时的应用名（首句占位名）；名字变了说明异步取名已回填，可以停轮询 */
let appNameAtPollStart = ''
/** 取名通常 1~3 秒，留 60 秒余量足够；超过仍没回来就不再打扰后端 */
const APP_NAME_POLL_MAX_MS = 60_000

const refreshAppNameQuietly = async () => {
  const id = appId.value ? String(appId.value) : ''
  if (!id) return
  // 超时自停：避免异常路径下定时器无人回收
  if (Date.now() - appNamePollStartAt > APP_NAME_POLL_MAX_MS) {
    stopAppNamePolling()
    return
  }
  try {
    const res = await getAppVoById({ id })
    if (res.data.code === 0 && res.data.data) {
      const name = res.data.data.appName
      // 只更新名称相关字段，避免整对象替换触发下游 computed / 弹窗重渲染
      appInfo.value = { ...appInfo.value, ...res.data.data }
      // 名字已经不再是占位名，说明回填完成，无需继续轮询
      if (name && name !== appNameAtPollStart) {
        stopAppNamePolling()
      }
    }
  } catch {
    /* 轮询失败不打扰用户 */
  }
}

const stopAppNamePolling = () => {
  if (appNameTimer) {
    clearInterval(appNameTimer)
    appNameTimer = null
  }
}

const startAppNamePolling = () => {
  stopAppNamePolling()
  appNamePollStartAt = Date.now()
  appNameAtPollStart = appInfo.value?.appName || ''
  // 取名通常 1~3 秒完成，先补一次，之后每 5 秒兜底。
  // 注意这里不单独 setTimeout：否则停止轮询时那个延时任务仍会跑一次，
  // 变成"点了停止后还偷偷发一次 getAppVoById"。首次探测交给首次 interval 之前的立即调用。
  void refreshAppNameQuietly()
  appNameTimer = setInterval(refreshAppNameQuietly, 5000)
}

// 应用信息晚于生成开始拿到时，补一次名称
watch(
  () => appInfo.value?.appName,
  (name) => {
    if (name && isGenerating.value && appId.value) {
      generationStore.start(String(appId.value), name)
    }
  },
)

// keep-alive 恢复：期间可能又追加了大量流式内容，把视图拉回底部
onActivated(() => {
  nextTick(() => scrollToBottom())
})

// 清理资源。
// 注意：这里**不再取消生成**。对话页被 keep-alive 缓存，切页面只是 deactivate，
// 用户切回来要继续看到流式输出；真正的取消只由「停止生成」按钮触发。
onUnmounted(() => {
  window.removeEventListener('message', onWindowMessage)
  stopAppNamePolling()
  stopSnapshotPolling()
  // 这里绝不取消生成：keep-alive 达到上限淘汰旧实例时，
  // 曾经的"兜底取消"会把用户正在跑的应用中断掉（现象：连续新建几个应用，前面几个全变成"已被用户中断"）。
  // 生成交给流自己跑完，真正的取消只由「停止生成」按钮触发。
})
</script>

<style scoped>
#appChatPage {
  /* 现在由 BasicLayout 的 .app-main 提供确定高度，页面撑满它即可 */
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
  background: transparent;
}

/* 换方案状态条：与 header-bar 左右内边距对齐，不额外挤占高度 */
.regen-progress-bar {
  padding: 0 16px 10px;
}

.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px 12px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.code-gen-type-tag {
  font-size: 12px;
}

.app-name {
  margin: 0;
  font-size: 17px;
  font-weight: 500;
  color: var(--ai-title);
  letter-spacing: 0.02em;
}

.header-right {
  display: flex;
  gap: 10px;
}

.main-content {
  flex: 1;
  display: flex;
  gap: 14px;
  padding: 4px 8px 8px;
  overflow: hidden;
}

.chat-section {
  flex: 2;
  display: flex;
  flex-direction: column;
  /* 原先是 0.62/0.46 的浅蓝白渐变 + 24px 毛玻璃。
     浅色下确实能让背景渐变透上来，但这是硬编码的浅色：
     深色主题里 rgba(247,249,254,0.62) 压在纯黑上直接混成中灰，
     整个对话面板就成了"银灰色"——这才是发灰的根源，不是底色。
     改成实心表层色，深浅两套主题各自成立。 */
  background: var(--ai-surface);
  border-radius: 12px;
  border: 1px solid var(--ai-border);
  box-shadow: var(--ai-shadow);
  overflow: hidden;
  position: relative;
}

.chat-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--ai-border-soft);
  background: var(--ai-surface);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.chat-header-title {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--ai-title);
  letter-spacing: 0.01em;
}

.chat-header-sub {
  font-size: 12px;
  color: var(--ai-muted);
  margin-left: 4px;
}

.thinking-all-toggle {
  margin-left: auto;
  flex-shrink: 0;
  padding: 4px 10px;
  border: 1px solid var(--ai-border-soft);
  border-radius: 6px;
  background: transparent;
  color: var(--ai-muted);
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.thinking-all-toggle:hover {
  background: var(--ai-surface-hover, rgba(255, 184, 0, 0.06));
  color: var(--ai-text);
}

.messages-container {
  flex: 1;
  padding: 14px;
  overflow-y: auto;
  scroll-behavior: smooth;
  position: relative;
}

.message-item {
  margin-bottom: 14px;
  border-radius: 12px;
}

/* 跳转后的短暂高亮，帮助定位到具体某一轮 */
.message-item.is-jump-highlight {
  animation: jump-flash 1.2s ease-out;
}

@keyframes jump-flash {
  0% {
    background: rgba(var(--ai-accent-rgb), 0.14);
  }
  100% {
    background: transparent;
  }
}

.user-message {
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  gap: 8px;
}

.ai-message {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  gap: 8px;
}

.message-content {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 10px;
  line-height: 1.6;
  word-wrap: break-word;
  font-size: 14px;
  letter-spacing: 0.01em;
}

.user-message .message-content {
  background: linear-gradient(135deg, var(--ai-primary), var(--ai-primary-strong));
  color: #fff;
}

.user-message-body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  max-width: 70%;
}

.user-message-body .message-content {
  max-width: 100%;
}

.message-attachments {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.message-attachment-chip {
  display: inline-flex;
  align-items: center;
  max-width: 200px;
  padding: 2px 8px;
  border: 1px solid var(--ai-glass-border);
  border-radius: 6px;
  background: var(--ai-surface-soft);
  font-size: 12px;
  color: var(--ai-text);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.message-attachment-chip:hover {
  border-color: var(--ai-primary);
  color: var(--ai-primary);
}

.attachment-detail-image {
  display: block;
  max-width: 100%;
  margin: 0 auto;
}

.attachment-detail-content {
  margin: 0;
  max-height: 60vh;
  overflow: auto;
  padding: 12px;
  border-radius: 8px;
  background: var(--ai-surface-soft);
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.attachment-detail-empty {
  margin: 0;
  color: var(--ai-muted);
  text-align: center;
}

.ai-message .message-content {
  background: var(--ai-surface-soft);
  color: var(--ai-title);
  padding: 8px 12px;
  border: 1px solid var(--ai-border);
  box-shadow: 0 2px 10px rgba(var(--ai-ink-rgb), 0.05);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.tool-call-block {
  margin: 6px 0;
  border: 1px solid var(--ai-border-soft);
  border-radius: 8px;
  background: rgba(var(--ai-ink-rgb), 0.02);
  overflow: hidden;
}

.tool-call-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--ai-text);
}

.tool-call-icon {
  display: inline-flex;
  flex-shrink: 0;
  color: var(--ai-muted);
}

.tool-call-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool-call-toggle {
  flex-shrink: 0;
  padding: 0 2px;
  border: none;
  background: transparent;
  color: var(--ai-muted);
  font-size: 12px;
  cursor: pointer;
}

.tool-call-toggle:hover {
  color: var(--ai-primary);
}

.tool-call-detail {
  padding: 8px 12px;
  border-top: 1px solid var(--ai-border-soft);
  font-size: 12px;
}

.tool-call-block.is-pending .tool-call-icon {
  color: var(--ai-primary);
  animation: thinking-pulse 1.4s ease-in-out infinite;
}

.tool-call-block.is-fail {
  border-color: rgba(239, 68, 68, 0.35);
  background: rgba(239, 68, 68, 0.03);
}

.tool-call-block.is-fail .tool-call-icon,
.tool-call-block.is-fail .tool-call-text {
  color: #d93025;
}

.thinking-bubble {
  margin-bottom: 10px;
  border: 1px solid rgba(255, 184, 0, 0.15);
  border-radius: 8px;
  overflow: hidden;
  background: rgba(255, 184, 0, 0.03);
}

.thinking-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  cursor: pointer;
  user-select: none;
  font-size: 13px;
  color: var(--ai-muted);
  transition: background 0.2s;
}

.thinking-header:hover {
  background: rgba(255, 184, 0, 0.05);
}

.thinking-icon {
  font-size: 14px;
}

.thinking-hint {
  margin-left: 6px;
  font-size: 12px;
  color: var(--ai-muted);
  animation: thinking-pulse 1.4s ease-in-out infinite;
}

@keyframes thinking-pulse {
  0%,
  100% {
    opacity: 0.45;
  }
  50% {
    opacity: 1;
  }
}

.thinking-toggle {
  margin-left: auto;
  font-size: 12px;
  color: var(--ai-muted);
}

.thinking-body {
  padding: 8px 12px;
  border-top: 1px solid rgba(255, 184, 0, 0.1);
  font-size: 13px;
  color: var(--ai-text);
  line-height: 1.7;
}

.message-avatar {
  flex-shrink: 0;
}

.loading-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ai-muted);
  font-size: 14px;
  letter-spacing: 0.01em;
}

.load-more-container {
  text-align: center;
  padding: 6px 0;
  margin-bottom: 14px;
}

.load-more-container :deep(.ant-btn-link) {
  color: var(--ai-muted);
  font-size: 13px;
}

.load-more-container :deep(.ant-btn-link:hover) {
  color: var(--ai-primary);
}

.input-container {
  padding: 8px 14px;
  background: transparent;
  border-top: 1px solid var(--ai-border-soft);
}

.input-wrapper {
  position: relative;
}

.input-wrapper :deep(.ant-input) {
  padding-right: 16px;
  padding-bottom: 54px;
  border: 1px solid rgba(var(--ai-ink-rgb), 0.12);
  border-radius: 10px;
  /* 用 soft 而不是 surface：深色主题下输入框要比所在面板亮一档才看得出边界 */
  background: var(--ai-surface-soft);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: inset 0 1px 2px rgba(var(--ai-ink-rgb), 0.03);
  color: var(--ai-title);
  font-size: 14px;
  letter-spacing: 0.01em;
  caret-color: var(--ai-primary);
}

.input-wrapper :deep(.ant-input:hover) {
  background: var(--ai-surface);
}

.input-wrapper :deep(.ant-input:focus) {
  border-color: rgba(var(--ai-accent-rgb), 0.2);
  background: var(--ai-surface);
  box-shadow: inset 0 0 0 1px rgba(var(--ai-accent-rgb), 0.08), 0 0 16px rgba(var(--ai-accent-rgb), 0.03);
}

.input-wrapper :deep(.ant-input::placeholder) {
  color: var(--ai-muted);
}

.upload-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0 0 8px;
}

.upload-file {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border: 1px solid var(--ai-glass-border);
  border-radius: 6px;
  background: var(--ai-surface-soft);
  font-size: 12px;
  color: var(--ai-text);
  max-width: 180px;
}

.upload-file-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.upload-file-close {
  font-size: 11px;
  cursor: pointer;
  flex-shrink: 0;
  color: var(--ai-muted);
  transition: color 0.2s;
}

.upload-file-close:hover {
  color: #ff4d4f;
}

.input-actions {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  pointer-events: none;
}

.input-actions-center {
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.model-select {
  width: 220px;
}

/* 模型下拉：与首页同款的冷色胶囊（不描边，仅底色区分） */
.input-actions-center :deep(.model-select) {
  height: 30px !important;
  line-height: 30px !important;
}

.input-actions-center :deep(.model-select .ant-select-selector) {
  display: flex !important;
  align-items: center !important;
  /* 值与首页一致：在框内水平居中 */
  justify-content: center !important;
  height: 30px !important;
  line-height: 30px !important;
  padding: 0 26px 0 8px !important;
  overflow: hidden !important;
  border-radius: 999px !important;
  border: none !important;
  background: linear-gradient(180deg, rgba(var(--ai-accent-rgb), 0.1), rgba(var(--ai-accent-rgb), 0.065)) !important;
  box-shadow: none !important;
}

/* 交互态：用双类名把特异性提到 6，压过全局 .ant-select-focused 规则(5)，
   否则聚焦时会出现多余的内层聚焦环 */
.input-actions-center.input-actions-center :deep(.model-select:hover .ant-select-selector),
.input-actions-center.input-actions-center :deep(.model-select.ant-select-focused .ant-select-selector),
.input-actions-center.input-actions-center :deep(.model-select.ant-select-open .ant-select-selector) {
  background: linear-gradient(180deg, rgba(var(--ai-accent-rgb), 0.16), rgba(var(--ai-accent-rgb), 0.1)) !important;
  border: none !important;
  box-shadow: none !important;
}

/* 值 / 占位符：显式 flex 垂直居中；并关掉 antd 的 ::after 基线伪元素（会撑高行盒顶偏文字） */
.input-actions-center :deep(.model-select .ant-select-selection-item),
.input-actions-center :deep(.model-select .ant-select-selection-placeholder) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  min-width: 0 !important;
  height: 30px !important;
  line-height: 1 !important;
  font-size: 13px;
}

.input-actions-center :deep(.model-select .ant-select-selection-item::after),
.input-actions-center :deep(.model-select .ant-select-selection-placeholder::after) {
  display: none !important;
}

.input-actions-center :deep(.model-select .ant-select-selection-item),
.input-actions-center :deep(.model-select .ant-select-selection-search-input) {
  color: var(--ai-title) !important;
  font-weight: 600;
}

.input-actions-center :deep(.model-select .ant-select-selection-placeholder) {
  color: var(--ai-muted) !important;
}

.input-actions-center :deep(.model-select .ant-select-arrow) {
  inset-inline-end: 10px;
  color: rgba(var(--ai-accent-rgb), 0.85) !important;
  font-size: 11px;
}

.input-actions-center :deep(.model-select.ant-select-disabled .ant-select-selector) {
  opacity: 0.6;
}

.input-actions-center :deep(.model-select.ant-select-disabled .ant-select-selection-item) {
  color: var(--ai-muted) !important;
}

.glass-toggle {
  cursor: pointer;
  user-select: none;
  display: inline-flex;
  align-items: center;
}
.glass-toggle-track {
  position: relative;
  width: 60px;
  height: 28px;
  border-radius: 14px;
  background: rgba(var(--ai-ink-rgb), 0.08);
  border: 1px solid var(--ai-glass-border);
  transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.glass-toggle.active .glass-toggle-track {
  background: rgba(var(--ai-accent-rgb), 0.2);
  border-color: rgba(var(--ai-accent-rgb), 0.3);
  box-shadow: 0 0 12px rgba(var(--ai-accent-rgb), 0.12);
}
.glass-toggle-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--ai-surface);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ai-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 1px 4px rgba(var(--ai-ink-rgb), 0.2);
}
.glass-toggle.active .glass-toggle-knob {
  left: 35px;
  background: var(--ai-primary);
  color: #fff;
  box-shadow: 0 0 12px rgba(var(--ai-accent-rgb), 0.35);
}

.input-actions-end {
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.upload-label {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  color: var(--ai-muted);
  padding: 4px 10px;
  border: 1px solid var(--ai-glass-border);
  border-radius: 6px;
  background: var(--ai-surface-soft);
  font-size: 13px;
  transition: all 0.3s;
  user-select: none;
  pointer-events: auto;
}

.upload-label:hover {
  color: var(--ai-primary) !important;
  border-color: rgba(var(--ai-accent-rgb), 0.2) !important;
  background: rgba(var(--ai-accent-rgb), 0.04) !important;
}

.send-button :deep(.ant-btn-loading-icon .anticon) {
  display: inline-flex;
  color: var(--ai-on-primary);
  animation: spin-ring 0.9s linear infinite;
}

/* AI 头像是一张"黑色线条 + 透明底"的 PNG，深色主题下会整个消失，
   所以统一垫一层浅底；浅色主题里它和卡片同色，看不出多余的东西 */
.ai-avatar-chip {
  background: #ffffff;
  border: 1px solid var(--ai-border-soft);
}

.send-button {
  flex-shrink: 0;
  pointer-events: auto;
}

.send-button :deep(.ant-btn-loading-icon .anticon svg) {
  width: 14px;
  height: 14px;
}

.stop-button {
  flex-shrink: 0;
  pointer-events: auto;
}

.preview-section {
  flex: 3;
  display: flex;
  flex-direction: column;
  /* 与左侧对话列保持一致的玻璃质感 */
  background: linear-gradient(180deg, var(--ai-surface) 0%, var(--ai-surface-soft) 100%);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: 12px;
  border: 1px solid var(--ai-border);
  box-shadow: var(--ai-card-shadow);
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid var(--ai-border-soft);
}

.preview-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--ai-title);
  letter-spacing: 0.02em;
}

.preview-actions {
  display: flex;
  gap: 8px;
}

.preview-content {
  flex: 1;
  position: relative;
  overflow: hidden;
  background: var(--ai-surface);
}

.preview-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--ai-muted);
  letter-spacing: 0.02em;
}

.placeholder-icon {
  font-size: 40px;
  margin-bottom: 14px;
  opacity: 0.4;
}

.preview-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.preview-spinner {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 1px solid rgba(var(--ai-accent-rgb), 0.1);
  background: rgba(var(--ai-accent-rgb), 0.03);
  box-shadow: 0 8px 24px rgba(var(--ai-accent-rgb), 0.06);
  animation: breathe 3s ease-in-out infinite;
}

.preview-spinner :deep(.ant-spin-dot) {
  width: 30px;
  height: 30px;
  animation: spin-ring 1s linear infinite;
}

.preview-spinner :deep(.ant-spin-dot-item) {
  width: 11px;
  height: 11px;
  background: linear-gradient(135deg, var(--ai-primary), var(--ai-accent-soft));
  box-shadow: 0 0 10px rgba(var(--ai-accent-rgb), 0.2);
}

.preview-loading-text {
  margin-top: 16px;
  color: var(--ai-title);
  font-size: 14px;
  font-weight: 400;
  letter-spacing: 0.04em;
}

.preview-loading-text::after {
  content: '';
  display: inline-block;
  width: 0;
  margin-left: 2px;
  animation: loading-dots 1.2s steps(4, end) infinite;
}

@keyframes loading-dots {
  0% { width: 0; }
  25% { width: 0.3em; }
  50% { width: 0.6em; }
  75% { width: 0.9em; }
  100% { width: 1.2em; }
}

.preview-iframe {
  width: 100%;
  height: 100%;
  border: none;
}

.selected-element-alert {
  /* 右侧留出浮动工具列（.chat-tools 距右 16px + 36px 按钮）的位置，
     否则 a-alert 的关闭按钮会被那列浮动按钮盖住，用户清不掉选中元素 */
  margin: 0 64px 0 16px;
}

/* ───── 对话区浮动工具（目录 / 回到顶部 / 回到底部） ───── */
.chat-tools {
  position: absolute;
  right: 16px;
  bottom: 160px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  z-index: 10;
}

.chat-tool-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--ai-border);
  background: var(--ai-glass-strong);
  backdrop-filter: blur(16px);
  color: var(--ai-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--ai-shadow);
  transition: all 0.25s;
}

.chat-tool-btn:hover {
  background: rgba(var(--ai-accent-rgb), 0.15);
  border-color: rgba(var(--ai-accent-rgb), 0.3);
  color: var(--ai-primary);
  box-shadow: 0 6px 24px rgba(var(--ai-accent-rgb), 0.15);
}

/* 会话目录弹层 */
.outline-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 260px;
  max-height: 320px;
  overflow-y: auto;
}

.outline-empty {
  margin: 0;
  padding: 8px;
  font-size: 13px;
  color: var(--ai-muted);
}

.outline-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--ai-text);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s, color 0.16s;
}

.outline-item:hover {
  background: var(--ai-chip-bg);
  color: var(--ai-primary);
}

.outline-index {
  flex-shrink: 0;
  width: 16px;
  font-size: 12px;
  color: var(--ai-muted);
  font-variant-numeric: tabular-nums;
}

.outline-text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 1024px) {
  .main-content {
    flex-direction: column;
  }
  .chat-section,
  .preview-section {
    flex: none;
    height: 50vh;
  }
}

@media (max-width: 768px) {
  /* 窄屏下模型选择框收窄，避免挤压两侧的上传 / 发送按钮 */
  .model-select {
    width: 168px;
  }

  .header-bar {
    padding: 8px 14px 10px;
  }
  .app-name {
    font-size: 15px;
  }
  .main-content {
    padding: 4px 6px 6px;
    gap: 8px;
  }
  .message-content {
    max-width: 85%;
  }

  .selected-element-alert {
    margin: 0 14px;
  }
  .selected-element-info {
    line-height: 1.4;
  }
  .element-header {
    margin-bottom: 6px;
  }
  .element-details {
    margin-top: 6px;
  }
  .element-item {
    margin-bottom: 3px;
    font-size: 13px;
  }
  .element-item:last-child {
    margin-bottom: 0;
  }
  .element-tag {
    font-family: 'Monaco', 'Menlo', monospace;
    font-size: 14px;
    font-weight: 500;
    color: var(--ai-primary);
  }
  .element-id {
    color: #e8a33d;
    margin-left: 4px;
  }
  .element-class {
    color: #fbbf24;
    margin-left: 4px;
  }
  .element-selector-code {
    font-family: 'Monaco', 'Menlo', monospace;
    background: var(--ai-surface-soft);
    padding: 2px 4px;
    border-radius: 3px;
    font-size: 12px;
    color: #f87171;
    border: 1px solid var(--ai-glass-border);
  }
  .edit-mode-active {
    background-color: #52c41a !important;
    border-color: #52c41a !important;
    color: white !important;
  }
  .edit-mode-active:hover {
    background-color: #73d13d !important;
    border-color: #73d13d !important;
  }
}
</style>

<template>
  <Layout>
    <div class="messages">
      <UiPageHeader
        :eyebrow="$t('messages.eyebrow')"
        :title="$t('common.messages')"
        :subtitle="$t('messages.subtitle')"
      >
        <template #actions>
          <UiButton v-if="canSendNotification" variant="accent" @click="openSendModal">
            <Send :size="14" aria-hidden="true" />
            <span>{{ $t('messages.sendNotification') }}</span>
          </UiButton>
          <UiButton variant="secondary" :disabled="loading" @click="refreshMessages">
            <RefreshCw :size="14" aria-hidden="true" :class="{ spinning: loading }" />
            <span>{{ loading ? $t('common.loading') : $t('common.refresh') }}</span>
          </UiButton>
          <UiButton
            v-if="selectedMessages.length > 0"
            variant="danger"
            :disabled="deleting"
            @click="deleteSelectedMessages"
          >
            <LoadingSpinner v-if="deleting" class="btn-spinner" size="small" variant="dots" />
            <span v-else>{{ $t('messages.deleteSelected', { count: selectedMessages.length }) }}</span>
          </UiButton>
        </template>
      </UiPageHeader>

      <p v-if="error" class="banner banner-danger" role="alert">
        {{ error }}
      </p>


      <div v-if="shouldShowNotificationPrompt" class="card prompt-slip">
        <div class="prompt-icon">
          <Bell :size="20" aria-hidden="true" />
        </div>
        <div class="prompt-text">
          <h3>{{ $t('messages.enableBrowserNotifications') }}</h3>
          <p>{{ $t('messages.enableBrowserNotificationsDescription') }}</p>
        </div>
        <div class="prompt-actions">
          <UiButton variant="primary" @click="requestNotificationPermission">
            {{ $t('messages.enableNotifications') }}
          </UiButton>
          <UiButton variant="secondary" @click="dismissNotificationPrompt">
            {{ $t('messages.dismiss') }}
          </UiButton>
        </div>
      </div>


      <MessageFilters
        ref="messageFiltersRef"
        :applications="applications"
        @change="handleFilterChange"
      />

      <div class="messages-list">

          <div class="select-all-container">
            <label class="checkbox-label">
              <input
                type="checkbox"
                :checked="allSelected"
                class="checkbox"
                @change="toggleSelectAll"
              />
              {{ $t('messages.selectAll') }}
            </label>
          </div>

          <article
            v-for="message in filteredMessages"
            :key="message.id"
            class="card slip"
            :class="[
              `card-stripe-${stripeTone(message.priority)}`,
              { 'message-selected': selectedMessages.includes(message.id) }
            ]"
            tabindex="0"
            role="button"
            :aria-label="message.title || $t('messages.content')"
            @click="openMessageDetail(message)"
            @keydown.self.enter.prevent="openMessageDetail(message)"
            @keydown.self.space.prevent="openMessageDetail(message)"
          >
            <div class="message-header">

              <label class="message-checkbox" @click.stop>
                <input
                  type="checkbox"
                  :checked="selectedMessages.includes(message.id)"
                  class="checkbox message-select-checkbox"
                  :aria-label="message.title || $t('messages.selectMessage')"
                  @change="toggleMessageSelection(message.id)"
                />
              </label>
              <h3 class="message-title">{{ message.title }}</h3>
              <div class="message-meta">
                <span class="message-priority" :class="`priority-${getPriorityLevel(message.priority ?? 1)}`">
                  {{ getPriorityLabel(message.priority, t) }}
                </span>
                <button
                  type="button"
                  class="btn btn-icon btn-sm btn-ghost delete-btn"
                  @click.stop="deleteMessage(message.id)"
                  :title="$t('messages.deleteMessage')"
                  :aria-label="$t('messages.deleteMessage')"
                >
                  <Trash2 :size="14" aria-hidden="true" />
                </button>
              </div>
            </div>
            <p class="message-content">{{ message.message }}</p>
            <div v-if="getMessageTags(message).length" class="message-tags">
              <UiBadge
                v-for="tag in getMessageTags(message)"
                :key="tag"
                class="tag-chip"
                mono
              >
                {{ tag }}
              </UiBadge>
            </div>
            <div class="message-footer">
              <span class="message-time" :title="formatDateTime(message.date)">{{ formatRelativeTime(message.date) }}</span>
              <span class="message-app-name">{{ getApplicationName(message.appid) }}</span>
            </div>
          </article>

          <EmptyState
            v-if="messages.length === 0 && !loading"
            type="messages"
            :title="$t('messages.noMessages')"
            :description="$t('messages.emptyDescription')"
          >
            <template #actions>
              <UiButton variant="secondary" :disabled="loading" @click="refreshMessages">
                <RefreshCw :size="14" aria-hidden="true" />
                <span>{{ $t('common.refresh') }}</span>
              </UiButton>
            </template>
          </EmptyState>


          <EmptyState
            v-else-if="messages.length > 0 && filteredMessages.length === 0 && !loading"
            type="search"
            :title="$t('messages.noSearchResults')"
            :description="$t('messages.noSearchResultsDescription')"
          >
            <template #actions>
              <UiButton variant="secondary" @click="clearFilters">
                <span>{{ $t('messages.resetFilters') }}</span>
              </UiButton>
            </template>
          </EmptyState>

          <div v-if="loading" class="loading-container">
            <LoadingSpinner :text="$t('messages.loadingMessages')" />
          </div>


          <div v-if="hasMore && !loading" class="load-more-container">
            <UiButton
              class="load-more-btn"
              variant="secondary"
              :disabled="loadingMore"
              @click="loadMore"
            >
              <LoadingSpinner v-if="loadingMore" class="btn-spinner" size="small" variant="dots" />
              <span v-else>{{ $t('messages.loadMore') }}</span>
            </UiButton>
          </div>


          <div v-if="!hasMore && messages.length > 0" class="no-more-messages">
            {{ $t('messages.noMoreMessages') }}
          </div>
        </div>

      <SendNotificationModal
        v-if="showSendModal"
        @close="closeSendModal"
        @submitted="handleMessageSent"
      />
      <MessageDetailModal
        v-if="showDetailModal && selectedMessage"
        :message="selectedMessage"
        @close="closeMessageDetail"
        @deleted="handleMessageDeleted"
        @tags-updated="handleTagsUpdated"
      />
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { getPriorityLevel, getPriorityLabel } from '@/utils/priority'
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { Bell, RefreshCw, Send, Trash2 } from '@lucide/vue'
import Layout from '@/components/Layout.vue'
import EmptyState from '@/components/EmptyState.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import MessageFilters from '@/components/MessageFilters.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import { useMessagesStore } from '@/stores/messages'
import { useAuthStore } from '@/stores/auth'
import SendNotificationModal from '@/components/SendNotificationModal.vue'
import MessageDetailModal from '@/components/MessageDetailModal.vue'
import { applicationApi } from '@/services/api'
import { ApiError } from '@/types'
import { showError, showSuccess } from '@/utils/errorHandler'
import { formatRelativeTime, formatDateTime } from '@/utils/datetime'
import { browserNotificationService } from '@/services/browserNotification'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { MESSAGE_TAGS_EXTRAS_KEY, extractMessageTags } from '@/utils/messageTags'
import type { Application, Message } from '@/types'

const { t } = useI18n()
const { confirm: confirmDialog } = useConfirmDialog()
const route = useRoute()
const router = useRouter()

const messagesStore = useMessagesStore()
const authStore = useAuthStore()

const loading = computed(() => messagesStore.loading)
const loadingMore = computed(() => messagesStore.loadingMore)
const error = computed(() => messagesStore.error)
const messages = computed(() => messagesStore.messages)
const hasMore = computed(() => messagesStore.hasMore)


const applications = ref<Application[]>([])


const selectedMessages = ref<number[]>([])
const deleting = ref(false)


const filters = ref({
  applicationId: '',
  priority: '',
  search: ''
})


const filteredMessages = computed(() => {
  let filtered = messages.value


  if (filters.value.applicationId) {
    filtered = filtered.filter(msg => msg.appid.toString() === String(filters.value.applicationId))
  }


  if (filters.value.priority !== '') {
    filtered = filtered.filter(msg => String(getPriorityLevel(msg.priority ?? 1)) === filters.value.priority)
  }


  if (filters.value.search) {
    const searchTerm = filters.value.search.toLowerCase()
    filtered = filtered.filter(msg =>
      msg.title?.toLowerCase().includes(searchTerm) ||
      msg.message.toLowerCase().includes(searchTerm)
    )
  }

  return filtered
})


const allSelected = computed(() => {
  return filteredMessages.value.length > 0 &&
    selectedMessages.value.length === filteredMessages.value.length
})



const messageFiltersRef = ref<InstanceType<typeof MessageFilters> | null>(null)

function clearFilters() {
  filters.value = { applicationId: '', priority: '', search: '' }
  messageFiltersRef.value?.resetFilters()
  selectedMessages.value = []
}



const getApplicationName = (appid: number) => {
  const app = applications.value.find(a => a.id === appid)
  return app?.name || t('messages.unknownApplication')
}


const stripeTone = (priority: number | undefined) => {
  const tones = ['info', 'neutral', 'warning', 'danger']
  return tones[getPriorityLevel(priority ?? 1)]
}


const getMessageTags = (message: Message): string[] => extractMessageTags(message.extras)

const handleTagsUpdated = (payload: { id: number; tags: string[] }) => {
  const target = messages.value.find(message => message.id === payload.id)
  if (target) {
    target.extras = { ...(target.extras || {}), [MESSAGE_TAGS_EXTRAS_KEY]: payload.tags }
  }
  if (selectedMessage.value?.id === payload.id) {
    selectedMessage.value = {
      ...selectedMessage.value,
      extras: { ...(selectedMessage.value.extras || {}), [MESSAGE_TAGS_EXTRAS_KEY]: payload.tags }
    }
  }
}

const refreshMessages = () => {
  return messagesStore.fetchMessages({ limit: 100 })
}






const openMessageFromQuery = () => {
  const raw = route.query.messageId
  const messageId = Number(Array.isArray(raw) ? raw[0] : raw)
  if (!Number.isSafeInteger(messageId) || messageId <= 0) return

  const target = messages.value.find(m => m.id === messageId)
  if (target) {
    openMessageDetail(target)
  }
  const cleared = { ...route.query }
  delete cleared.messageId
  void router.replace({ query: cleared })
}

const deleteMessage = async (id: number) => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('messages.deleteConfirm'),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })

  if (confirmed) {
    try {
      await messagesStore.deleteMessage(id)
      showSuccess(t('messages.deleteSuccess'))
    } catch (error) {
      showError(error as ApiError, t('messages.deleteError'))
    }
  }
}

const loadMore = async () => {
  try {
    await messagesStore.loadMoreMessages()
  } catch (error) {
    showError(error as ApiError, t('messages.loadMoreFailed'))
  }
}


const toggleMessageSelection = (messageId: number) => {
  const index = selectedMessages.value.indexOf(messageId)
  if (index === -1) {
    selectedMessages.value.push(messageId)
  } else {
    selectedMessages.value.splice(index, 1)
  }
}

const toggleSelectAll = () => {
  if (allSelected.value) {

    selectedMessages.value = []
  } else {

    selectedMessages.value = filteredMessages.value.map(msg => msg.id)
  }
}

const deleteSelectedMessages = async () => {
  if (selectedMessages.value.length === 0) return

  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('messages.deleteMultipleConfirm', { count: selectedMessages.value.length }),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })

  if (confirmed) {
    try {
      for (const id of selectedMessages.value) {
        await messagesStore.deleteMessage(id)
      }

      showSuccess(t('messages.deleteMultipleSuccess', { count: selectedMessages.value.length }))
      selectedMessages.value = []
    } catch (error) {
      showError(error as ApiError, t('messages.deleteMultipleError'))
    }
  }
}


const handleFilterChange = (newFilters: any) => {
  filters.value = { ...newFilters }
}


const loadApplications = async () => {
  try {
    const response = await applicationApi.getApplications()
    applications.value = response.data || []
  } catch (error) {
    console.error('Failed to load applications:', error)
  }
}

onMounted(() => {
  void refreshMessages().then(openMessageFromQuery)
  loadApplications()
  checkNotificationPrompt()
})

const showSendModal = ref(false)
const showDetailModal = ref(false)
const selectedMessage = ref<Message | null>(null)

const openMessageDetail = (message: Message) => {
  selectedMessage.value = message
  showDetailModal.value = true
}

const closeMessageDetail = () => {
  showDetailModal.value = false
  selectedMessage.value = null
}

const handleMessageDeleted = (id: number) => {
  const index = selectedMessages.value.indexOf(id)
  if (index !== -1) {
    selectedMessages.value.splice(index, 1)
  }
  closeMessageDetail()
}
const openSendModal = () => {
  showSendModal.value = true
}
const closeSendModal = () => {
  showSendModal.value = false
}
const handleMessageSent = (msg: Message) => {
  messagesStore.addMessage(msg)
  showSuccess(t('messages.sentSuccessfully'))
  closeSendModal()
}
const canSendNotification = computed(() => {
  return (authStore.user?.admin === true) || applications.value.length > 0
})


const shouldShowNotificationPrompt = ref(true)

const checkNotificationPrompt = () => {
  if (!browserNotificationService.isNotificationSupported() ||
      browserNotificationService.getPermission() !== 'default') {
    shouldShowNotificationPrompt.value = false
    return
  }


  const dismissed = localStorage.getItem('notification-prompt-dismissed')
  if (dismissed) {
    shouldShowNotificationPrompt.value = false
  }
}

const requestNotificationPermission = async () => {
  try {
    await browserNotificationService.requestPermission()
    shouldShowNotificationPrompt.value = false
  } catch (error) {
    console.error('Failed to request notification permission:', error)
  }
}

const dismissNotificationPrompt = () => {
  shouldShowNotificationPrompt.value = false
  localStorage.setItem('notification-prompt-dismissed', 'true')
}
</script>

<style scoped>
.banner {
  margin: 0 0 var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--line-1);
  border-left-width: 3px;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.banner-danger {
  background-color: var(--tone-danger-bg);
  border-left-color: var(--tone-danger);
  color: var(--tone-danger-text);
}


.prompt-slip {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
  padding: var(--space-4) var(--space-5);
  border-left: 3px solid var(--tone-info);
}

.prompt-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background-color: var(--tone-info-bg);
  color: var(--tone-info);
}

.prompt-text {
  flex: 1;
  min-width: 0;
}

.prompt-text h3 {
  margin: 0 0 var(--space-1);
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--ink-1);
}

.prompt-text p {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--ink-3);
}

.prompt-actions {
  display: flex;
  flex-shrink: 0;
  gap: var(--space-2);
}


.messages-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-height: 70vh;
  overflow-y: auto;
  padding-right: var(--space-1);
}

.select-all-container {
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  background-color: var(--paper-sunken);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--ink-2);
  cursor: pointer;
}

.checkbox {
  width: 16px;
  height: 16px;
  accent-color: var(--color-primary);
}


.message-select-checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
}


.slip {
  padding: var(--space-4) var(--space-5);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.slip:hover {
  background-color: var(--paper-hover);
}

.slip:active {
  transform: translateY(1px);
}



.slip.message-selected,
.slip.message-selected:hover {
  background-color: var(--accent-soft);
  border-top-color: var(--accent);
  border-right-color: var(--accent);
  border-bottom-color: var(--accent);
}

.message-header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

.message-checkbox {
  flex-shrink: 0;

  margin: -6px;
  padding: 6px;
  padding-top: 8px;
}

.message-title {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
}

.message-meta {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
}

.message-priority {
  padding: 2px var(--space-2);
  border-radius: var(--radius-pill);
  font-family: var(--font-display);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}

.priority-0 { background: var(--color-priority-low-bg); color: var(--color-priority-low-text); }
.priority-1 { background: var(--color-priority-normal-bg); color: var(--color-priority-normal-text); }
.priority-2 { background: var(--color-priority-high-bg); color: var(--color-priority-high-text); }
.priority-3 { background: var(--color-priority-emergency-bg); color: var(--color-priority-emergency-text); }

.delete-btn {
  color: var(--tone-danger-text);
}

.delete-btn:hover:not(:disabled) {
  background-color: var(--tone-danger-bg);
  color: var(--tone-danger-text);
}

.message-content {
  margin-bottom: var(--space-3);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  color: var(--ink-2);
}

.message-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.message-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px dashed var(--line-1);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--ink-3);
}

.message-app-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loading-container {
  display: flex;
  justify-content: center;
  padding: var(--space-8);
}

.load-more-container {
  display: flex;
  justify-content: center;
  padding: var(--space-2);
}

.no-more-messages {
  padding: var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-align: center;
  color: var(--ink-3);
}

.spinning {
  animation: message-refresh-spin 1s linear infinite;
}

@keyframes message-refresh-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spinning {
    animation: none;
  }
}

@media (max-width: 768px) {
  .prompt-slip {
    flex-direction: column;
    align-items: flex-start;
  }

  .prompt-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .message-header {
    flex-wrap: wrap;
  }

  .message-title {
    flex-basis: calc(100% - var(--space-8));
  }
}
</style>

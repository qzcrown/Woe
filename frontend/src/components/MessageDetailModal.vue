<template>
  <BaseModal max-width="640px" @close="emitClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ $t('messages.messageDetail') }}</p>
        <h2 class="modal-title">{{ message.title || $t('messages.noTitle') }}</h2>
      </div>
    </template>


    <div class="detail-header">
      <span class="message-priority" :class="`priority-${getPriorityLevel(message.priority ?? 1)}`">
        {{ getPriorityLabel(message.priority, t) }}
      </span>
      <dl class="detail-meta">
        <div class="detail-meta-item">
          <dt>{{ $t('messages.application') }}</dt>
          <dd>
            <span v-if="loadingApp">{{ $t('common.loading') }}...</span>
            <span v-else-if="application">{{ application.name }}</span>
            <span v-else class="app-not-found">{{ $t('messages.applicationNotFound') }}</span>
          </dd>
        </div>
        <div class="detail-meta-item">
          <dt>{{ $t('messages.messageId') }}</dt>
          <dd>{{ message.id }}</dd>
        </div>
        <div class="detail-meta-item">
          <dt>{{ $t('messages.messageDate') }}</dt>
          <dd>{{ formatDateTime(message.date) }}</dd>
        </div>
      </dl>
    </div>

    <hr class="ds-perforation" />


    <MessageContent class="message-content-display" :content="message.message" />


    <div v-if="tags.length" class="message-tags-section">
      <h4 class="extras-title">{{ $t('messages.tags') }}</h4>
      <div class="message-tags-list">
        <UiBadge v-for="tag in tags" :key="tag" class="tag-chip" mono>
          {{ tag }}
        </UiBadge>
      </div>
    </div>


    <div
      v-for="slot in messageActionSlots"
      :key="slot.modulePath"
      class="message-plugin-actions"
    >
      <component
        :is="slot.component"
        :message="message"
        :instances="instancesFor(slot.modulePath)"
        :host="uiHost"
        @update-tags="handleUpdateTags"
      />
    </div>


    <div v-if="hasExtras" class="extras-section">
      <h4 class="extras-title">{{ $t('messages.extrasData') }}</h4>
      <div v-for="(value, key) in message.extras" :key="key" class="extras-item">
        <span class="extras-key">{{ key }}:</span>
        <span class="extras-value">{{ renderExtrasValue(value) }}</span>
      </div>
    </div>

    <template #footer>
      <UiButton variant="secondary" @click="handleCopy">
        <Copy :size="14" aria-hidden="true" />
        <span>{{ $t('messages.copyMessage') }}</span>
      </UiButton>
      <UiButton variant="danger" :disabled="deleting" @click="handleDelete">
        {{ deleting ? $t('common.loading') : $t('common.delete') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { getPriorityLevel, getPriorityLabel } from '@/utils/priority'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Copy } from '@lucide/vue'
import BaseModal from '@/components/BaseModal.vue'
import MessageContent from '@/components/MessageContent.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { useMessagesStore } from '@/stores/messages'
import { useAuthStore } from '@/stores/auth'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { showError, showSuccess } from '@/utils/errorHandler'
import { applicationApi, pluginApi } from '@/services/api'
import { formatDateTime } from '@/utils/datetime'
import { getPluginMessageActions } from '@/plugins/catalog'
import { createPluginUiHost } from '@/plugins/host'
import { extractMessageTags } from '@/utils/messageTags'
import type { Message, ApiError, Application, Plugin } from '@/types'
import type { PluginUiHost } from '@/plugins/types'

const props = defineProps<{ message: Message }>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'deleted', id: number): void
  (e: 'tags-updated', payload: { id: number; tags: string[] }): void
}>()

const { t } = useI18n()
const messagesStore = useMessagesStore()
const authStore = useAuthStore()
const { confirm: confirmDialog } = useConfirmDialog()
const deleting = ref(false)
const application = ref<Application | null>(null)
const loadingApp = ref(false)


const messageActionSlots = getPluginMessageActions()
const uiHost: PluginUiHost = createPluginUiHost({ ownerId: authStore.user?.id ?? 0 })
const pluginInstances = ref<Plugin[]>([])

const tags = ref<string[]>(extractMessageTags(props.message.extras))

watch(() => props.message, () => {
  tags.value = extractMessageTags(props.message.extras)
}, { deep: true, flush: 'sync' })

const emitClose = () => emit('close')

const hasExtras = computed(() => {
  return props.message.extras && Object.keys(props.message.extras).length > 0
})


const renderExtrasValue = (value: any): string => {
  if (value === null || value === undefined) return '-'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }

  return JSON.stringify(value)
}


const loadApplication = async () => {
  if (!props.message.appid) return

  loadingApp.value = true
  try {
    const response = await applicationApi.getApplication(props.message.appid)
    application.value = response.data
  } catch (error) {
    console.error('Failed to load application:', error)

  } finally {
    loadingApp.value = false
  }
}





const loadPluginInstances = async () => {
  if (messageActionSlots.length === 0) return
  try {
    const response = await pluginApi.getPlugins(uiHost.requestOptions)
    if (!uiHost.isCurrent()) return
    pluginInstances.value = response.data
  } catch (error) {
    if (uiHost.signal.aborted) return
    console.error('Failed to load plugin instances:', error)
    pluginInstances.value = []
  }
}

const instancesFor = (modulePath: string): Plugin[] =>
  pluginInstances.value.filter(plugin => plugin.modulePath === modulePath)


const handleUpdateTags = (payload: { messageId: number; tags: string[] }) => {
  if (!uiHost.isCurrent() || payload.messageId !== props.message.id) return
  tags.value = payload.tags
  emit('tags-updated', { id: payload.messageId, tags: payload.tags })
}


const handleCopy = async () => {
  try {
    const clipboard = navigator.clipboard
    if (!clipboard?.writeText) throw new Error('clipboard API unavailable')
    await clipboard.writeText(props.message.message)
    showSuccess(t('messages.copied'))
  } catch (error) {
    showError(error as ApiError, t('messages.copyMessageError'))
  }
}

const handleDelete = async () => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('messages.deleteConfirm'),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })

  if (confirmed) {
    deleting.value = true
    try {
      await messagesStore.deleteMessage(props.message.id)
      showSuccess(t('messages.deleteSuccess'))
      emit('deleted', props.message.id)
      emit('close')
    } catch (error) {
      showError(error as ApiError, t('messages.deleteError'))
    } finally {
      deleting.value = false
    }
  }
}


onMounted(() => {
  loadApplication()
  loadPluginInstances()
})

onUnmounted(() => {
  uiHost.dispose()
})
</script>

<style scoped>
.slip-heading {
  min-width: 0;
}

.modal-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
  word-break: break-word;
}

.detail-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.message-priority {
  display: inline-block;
  padding: 2px var(--space-3);
  border-radius: var(--radius-pill);
  font-family: var(--font-display);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  flex-shrink: 0;
}

.priority-0 { background: var(--color-priority-low-bg); color: var(--color-priority-low-text); }
.priority-1 { background: var(--color-priority-normal-bg); color: var(--color-priority-normal-text); }
.priority-2 { background: var(--color-priority-high-bg); color: var(--color-priority-high-text); }
.priority-3 { background: var(--color-priority-emergency-bg); color: var(--color-priority-emergency-text); }


.detail-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--space-3);
  width: 100%;
  margin: 0;
}

.detail-meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.detail-meta dt {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.detail-meta dd {
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--ink-1);
  word-break: break-word;
}


.app-not-found {
  color: var(--ink-3);
  font-style: italic;
}


.message-content-display {
  background-color: var(--paper-sunken);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--ink-1);
  line-height: var(--leading-relaxed);
  font-size: var(--text-sm);
  margin-bottom: var(--space-4);
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid var(--line-1);
}

.message-content-display::-webkit-scrollbar {
  width: 6px;
}

.message-content-display::-webkit-scrollbar-track {
  background: transparent;
}

.message-content-display::-webkit-scrollbar-thumb {
  background: var(--line-2);
  border-radius: var(--radius-pill);
}

.message-content-display::-webkit-scrollbar-thumb:hover {
  background: var(--line-3);
}

.message-tags-section {
  margin-bottom: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line-2);
}

.message-tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.message-plugin-actions {
  margin-bottom: var(--space-4);
}

.extras-section {
  margin-top: var(--space-1);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line-2);
}

.extras-title {
  margin: 0 0 var(--space-3);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-1);
}

.extras-item {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background-color: var(--paper-sunken);
  border-radius: var(--radius-sm);
}

.extras-key {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
  color: var(--ink-2);
}

.extras-value {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  white-space: pre-wrap;
  word-break: break-all;
  color: var(--ink-1);
}
</style>

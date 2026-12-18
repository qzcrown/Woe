<template>
  <BaseModal @close="emitClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ $t('messages.sendEyebrow') }}</p>
        <h2 class="modal-title">{{ $t('messages.sendNotification') }}</h2>
      </div>
    </template>

    <div class="slip-form">
      <UiField :label="$t('messages.targetApplication')" :error="errors.appId">
        <template #default="{ id }">
          <select :id="id" v-model="form.appId" class="select">
            <option value="" disabled>{{ $t('messages.selectApplicationPlaceholder') }}</option>
            <option v-for="app in applications" :key="app.id" :value="app.id">
              {{ app.name }}
            </option>
          </select>
        </template>
      </UiField>

      <div class="field-pair">
        <UiField :label="$t('messages.notificationType')">
          <template #default="{ id }">
            <select :id="id" v-model="form.type" class="select" @change="updatePriorityByType">
              <option value="success">{{ $t('common.success') }}</option>
              <option value="error">{{ $t('common.error') }}</option>
              <option value="warning">{{ $t('common.warning') }}</option>
              <option value="info">{{ $t('common.info') }}</option>
            </select>
          </template>
        </UiField>

        <UiField :label="$t('messages.priority')">
          <template #default="{ id }">
            <select :id="id" v-model="form.priority" class="select" @change="handlePriorityChange">
              <option value="0">{{ $t('messages.priorityLow') }}</option>
              <option value="1">{{ $t('messages.priorityNormal') }}</option>
              <option value="2">{{ $t('messages.priorityHigh') }}</option>
              <option value="3">{{ $t('messages.priorityEmergency') }}</option>
            </select>
          </template>
        </UiField>
      </div>

      <UiField :label="$t('messages.titleLabel')" :error="errors.title">
        <UiInput v-model="form.title" :placeholder="$t('messages.titlePlaceholder') as string" />
      </UiField>

      <div class="field">
        <div class="content-header">
          <label class="label" for="send-content">{{ $t('messages.content') }}</label>
          <button
            type="button"
            class="render-toggle"
            :class="{ active: form.markdown }"
            :title="form.markdown ? ($t('messages.backToEdit') as string) : ($t('messages.previewRender') as string)"
            @click="onToggleRender"
          >
            <span class="render-toggle-mark">M↓</span>
            <span>{{ form.markdown ? $t('messages.backToEdit') : $t('messages.previewRender') }}</span>
          </button>
        </div>
        <div class="content-area">
          <UiTextarea
            v-if="!form.markdown"
            id="send-content"
            v-model="form.content"
            rows="4"
            :invalid="Boolean(errors.content)"
            :placeholder="$t('messages.contentPlaceholder') as string"
          />
          <div v-else ref="wysiwygHost" class="content-rendered markdown-body"></div>
        </div>
        <p v-if="errors.content" class="error-text">{{ errors.content }}</p>
      </div>


      <div class="advanced-section">
        <button type="button" class="collapse-toggle" @click="isAdvancedOpen = !isAdvancedOpen">
          <span class="collapse-icon" :class="{ 'is-open': isAdvancedOpen }">▶</span>
          <span>{{ $t('messages.advancedOptions') }}</span>
          <span v-if="form.tags.length > 0" class="tag-count">({{ form.tags.length }})</span>
        </button>

        <div v-show="isAdvancedOpen" class="collapse-content">

          <div class="field">
            <label class="label" for="send-tag-input">{{ $t('messages.filterTags') }}</label>


            <div v-if="form.tags.length > 0" class="selected-tags">
              <button v-for="(tag, index) in form.tags" :key="index"
                type="button" class="tag selected" @click="removeTag(index)"
                :title="$t('messages.removeTagNamed', { tag })"
                :aria-label="$t('messages.removeTagNamed', { tag })">
                {{ tag }}
                <span class="tag-remove"><X :size="12" aria-hidden="true" /></span>
              </button>
            </div>


            <div class="tag-input-wrapper">
              <input
                id="send-tag-input"
                v-model="newTagInput"
                class="input tag-input"
                :placeholder="$t('messages.tagPlaceholder')"
                @keydown.enter.prevent="addNewTag"
                @keydown.comma.prevent="addNewTag"
              />
              <UiButton class="tag-add-btn" variant="secondary" @click="addNewTag">
                {{ $t('common.add') }}
              </UiButton>
            </div>
            <p class="hint">{{ $t('messages.tagHint') }}</p>


            <div v-if="tagHistory.length > 0" class="tag-history">
              <div class="tag-history-label">{{ $t('messages.tagHistory') }}:</div>
              <div class="tag-history-list">
                <button
                  v-for="tag in availableHistoryTags"
                  :key="tag"
                  type="button"
                  class="tag history"
                  @click="addTagFromHistory(tag)"
                  :title="$t('messages.clickToAdd')"
                >
                  {{ tag }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <UiButton class="cancel-btn" variant="secondary" @click="emitClose">{{ $t('common.cancel') }}</UiButton>
      <UiButton class="submit-btn" :disabled="submitting" @click="submit">
        {{ submitting ? ($t('common.loading') as string) : ($t('messages.send') as string) }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onBeforeUnmount, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { X } from '@lucide/vue'
import BaseModal from '@/components/BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import { applicationApi, messageApi } from '@/services/api'
import type { Application, Message } from '@/types'
import { showError } from '@/utils/errorHandler'
import { authService } from '@/services/auth'
import { mountWysiwygEditor } from '@/utils/wysiwyg'

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submitted', msg: Message): void
}>()

const emitClose = () => emit('close')

const { t } = useI18n()

const applications = ref<Application[]>([])
const submitting = ref(false)


const isPriorityManuallySet = ref(false)


const isAdvancedOpen = ref(false)



const form = ref({
  appId: '' as number | '',
  type: 'info',
  priority: 1,
  title: '',
  content: '',
  tags: [] as string[],
  markdown: false
})



const wysiwygHost = ref<HTMLElement | null>(null)
let milkdownDestroy: (() => void) | null = null
const wysiwygLoading = ref(false)

const destroyWysiwyg = () => {
  milkdownDestroy?.()
  milkdownDestroy = null
  wysiwygLoading.value = false
}


const onToggleRender = () => {
  form.value.markdown = !form.value.markdown
  if (form.value.markdown) {
    void nextTick(() => startWysiwyg())
  } else {
    destroyWysiwyg()
  }
}

const startWysiwyg = async () => {
  if (!wysiwygHost.value || milkdownDestroy || wysiwygLoading.value) return
  wysiwygLoading.value = true
  try {
    if (!wysiwygHost.value) return
    const handle = await mountWysiwygEditor(wysiwygHost.value, form.value.content, (markdown) => {
      form.value.content = markdown
    })
    milkdownDestroy = handle.destroy
  } catch {

    form.value.markdown = false
    showError({ error: t('messages.editorLoadFailed') } as any, t('messages.editorLoadFailed'))
  } finally {
    wysiwygLoading.value = false
  }
}

watch(
  () => form.value.markdown,
  (on) => {
    if (on) {

      void nextTick(() => startWysiwyg())
    } else {
      destroyWysiwyg()
    }
  }
)

onBeforeUnmount(destroyWysiwyg)


const TAG_HISTORY_KEY = 'woe_message_tags_history'
const MAX_TAG_HISTORY = 20
const tagHistory = ref<string[]>([])
const newTagInput = ref('')

const errors = ref<{ appId?: string; title?: string; content?: string }>({})


const availableHistoryTags = computed(() => {
  return tagHistory.value.filter(tag => !form.value.tags.includes(tag))
})


const TAG_REGEX = /^[a-zA-Z0-9_-]+$/


const loadTagHistory = () => {
  try {
    const stored = localStorage.getItem(TAG_HISTORY_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed)) {

        tagHistory.value = parsed.filter(t =>
          typeof t === 'string' && t.length > 0 && TAG_REGEX.test(t)
        )
      }
    }
  } catch {
    tagHistory.value = []
  }
}


const saveTagHistory = () => {
  try {

    const safeTags = tagHistory.value.filter(t => TAG_REGEX.test(t))
    localStorage.setItem(TAG_HISTORY_KEY, JSON.stringify(safeTags))
  } catch {

  }
}


const addToHistory = (tag: string) => {
  const normalizedTag = tag.trim().toLowerCase()
  if (!normalizedTag) return


  const index = tagHistory.value.indexOf(normalizedTag)
  if (index > -1) {
    tagHistory.value.splice(index, 1)
  }


  tagHistory.value.unshift(normalizedTag)


  if (tagHistory.value.length > MAX_TAG_HISTORY) {
    tagHistory.value = tagHistory.value.slice(0, MAX_TAG_HISTORY)
  }

  saveTagHistory()
}


const addNewTag = () => {
  const tag = newTagInput.value.trim().toLowerCase()

  if (!tag) return


  if (!TAG_REGEX.test(tag)) {
    showError({ error: t('messages.invalidTagFormat') } as any, t('messages.invalidTagFormat'))
    return
  }


  if (form.value.tags.includes(tag)) {
    newTagInput.value = ''
    return
  }


  if (form.value.tags.length >= 10) {
    showError({ error: t('messages.tooManyTags') } as any, t('messages.tooManyTags'))
    return
  }

  form.value.tags.push(tag)
  addToHistory(tag)
  newTagInput.value = ''
}


const addTagFromHistory = (tag: string) => {
  if (form.value.tags.includes(tag)) return
  if (form.value.tags.length >= 10) {
    showError({ error: t('messages.tooManyTags') } as any, t('messages.tooManyTags'))
    return
  }
  form.value.tags.push(tag)
}


const removeTag = (index: number) => {
  form.value.tags.splice(index, 1)
}


const updatePriorityByType = () => {

  if (isPriorityManuallySet.value) return

  const typePriorityMap: Record<string, number> = {
    'error': 3,
    'warning': 2,
    'success': 1,
    'info': 0
  }

  form.value.priority = typePriorityMap[form.value.type] ?? 1
}


const handlePriorityChange = () => {
  isPriorityManuallySet.value = true
}

const validate = () => {
  const e: any = {}
  if (!form.value.appId) e.appId = (t('messages.validation.appRequired') as string)
  if (!form.value.title?.trim()) e.title = (t('messages.validation.titleRequired') as string)
  if (!form.value.content?.trim()) e.content = (t('messages.validation.contentRequired') as string)
  errors.value = e
  return Object.keys(e).length === 0
}

const loadApplications = async () => {
  try {
    const res = await applicationApi.getApplications()
    applications.value = res.data || []
    if (applications.value.length > 0) {
      authService.setApplicationsCache(applications.value)
    }
  } catch (err) {
    showError(err as any, t('messages.loadApplicationsFailed'))
  }
}

const submit = async () => {
  if (!validate()) return
  submitting.value = true
  try {
    const extras: Record<string, any> = { 'web::type': form.value.type }


    if (form.value.markdown) {
      extras['client::display'] = { contentType: 'text/markdown' }
    }


    if (form.value.tags.length > 0) {
      extras['woe::filter::tags'] = form.value.tags
    }

    const payload: Partial<Message> = {
      title: form.value.title,
      message: form.value.content,
      priority: form.value.priority,
      extras
    }
    const res = await messageApi.createMessage(Number(form.value.appId), payload)
    emit('submitted', res.data)
  } catch (err) {
    showError(err as any, (t('messages.sendFailed') as string))
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadApplications()
  loadTagHistory()

  updatePriorityByType()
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
}

.slip-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.field-pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--space-4);
}

.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.content-header .label {
  margin-bottom: 0;
}

.render-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: 2px var(--space-2);
  font-size: var(--text-xs);
  border: 1px solid var(--line-2);
  border-radius: var(--radius-xs);
  background-color: var(--paper-surface);
  color: var(--ink-2);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.render-toggle:hover {
  color: var(--ink-1);
  border-color: var(--color-border-focus);
}

.render-toggle.active {
  background-color: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
}

.render-toggle-mark {
  font-family: var(--font-mono);
  font-weight: 700;
}

.content-area {
  position: relative;
}

.content-rendered {
  min-height: 7.5rem;
  max-height: 40vh;
  overflow-y: auto;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line-2);
  border-radius: var(--radius-sm);
  background-color: var(--paper-surface);
}


.content-rendered :deep(.ProseMirror) {
  outline: none;
  min-height: 6rem;
}

.content-rendered :deep(.ProseMirror pre.code-block) {
  padding: var(--space-2);
}


.advanced-section {
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.collapse-toggle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 0;
  background-color: var(--paper-sunken);
  text-align: left;
  font-size: var(--text-sm);
  color: var(--ink-2);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.collapse-toggle:hover {
  background-color: var(--paper-hover);
}

.collapse-icon {
  font-size: var(--text-xs);
  transition: transform 0.2s;
}

.collapse-icon.is-open {
  transform: rotate(90deg);
}

.tag-count {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--ink-3);
}

.collapse-content {
  padding: var(--space-4);
  background-color: var(--paper-surface);
}


.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 2px var(--space-3);
  border: 1px solid var(--line-2);
  border-radius: var(--radius-pill);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.tag.selected {
  background-color: var(--accent-soft);
  border-color: var(--accent);

  color: var(--color-primary-hover);
}

.tag.selected:hover {
  background-color: var(--paper-hover);
}


.tag.selected:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 2px;
}

.tag.history {
  background-color: var(--paper-sunken);
  border-color: var(--line-2);
  color: var(--ink-2);
}

.tag.history:hover {
  background-color: var(--paper-hover);
}

.tag-remove {
  display: inline-flex;
  align-items: center;
  margin-left: var(--space-1);
}

.tag-input-wrapper {
  display: flex;
  gap: var(--space-2);
}

.tag-input {
  flex: 1;
}

.tag-history {
  margin-top: var(--space-3);
}

.tag-history-label {
  margin-bottom: var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.tag-history-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>

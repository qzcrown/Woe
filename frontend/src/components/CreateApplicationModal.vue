<template>
  <BaseModal @close="onClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ createdToken ? t('createApplication.createdEyebrow') : t('createApplication.eyebrow') }}</p>
        <h2 class="modal-title">{{ createdToken ? t('createApplication.createdTitle') : t('createApplication.title') }}</h2>
      </div>
    </template>

    <form v-if="!createdToken" class="form" @submit.prevent="onSubmit">
      <UiField :label="t('createApplication.name')" :error="nameError">
        <UiInput
          v-model="name"
          type="text"
          required
          :placeholder="t('createApplication.namePlaceholder')"
        />
      </UiField>

      <UiField :label="t('createApplication.description')">
        <UiTextarea
          v-model="description"
          :placeholder="t('createApplication.descriptionPlaceholder')"
        />
      </UiField>

      <UiField :label="t('createApplication.defaultPriority')" :hint="t('createApplication.priorityPlaceholder')">
        <UiInput v-model="defaultPriority" type="number" min="0" max="3" />
      </UiField>

      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>

    <div v-else class="token-reveal">
      <p class="token-label">{{ t('createApplication.tokenLabel') }}</p>
      <div class="token-value">
        <code class="token">{{ createdToken }}</code>
        <UiIconButton
          class="copy"
          variant="secondary"
          size="sm"
          :label="copied ? t('createApplication.tokenCopied') : t('createApplication.copyToken')"
          :title="copied ? t('createApplication.tokenCopied') : t('createApplication.copyToken')"
          @click="copyCreatedToken"
        >
          <Check v-if="copied" :size="14" aria-hidden="true" />
          <Copy v-else :size="14" aria-hidden="true" />
        </UiIconButton>
      </div>
      <p class="token-hint">{{ t('createApplication.tokenHint') }}</p>
    </div>

    <template #footer>
      <template v-if="!createdToken">
        <UiButton variant="secondary" :disabled="submitting" @click="onClose">
          {{ t('createApplication.cancel') }}
        </UiButton>
        <UiButton variant="accent" :disabled="submitting || !name" @click="onSubmit">
          {{ submitting ? t('createApplication.creating') : t('createApplication.create') }}
        </UiButton>
      </template>
      <UiButton v-else class="done" variant="accent" @click="onClose">
        {{ t('createApplication.done') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, Copy } from '@lucide/vue'
import BaseModal from './BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiIconButton from '@/components/ui/UiIconButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import { applicationApi } from '@/services/api'
import { authService, clientTokenStorageKey } from '@/services/auth'
import { showError } from '@/utils/errorHandler'
import { useCopyFeedback } from '@/composables/useCopyFeedback'
import { derivePublicForm, isEnhancedTokenForm } from '@/utils/enhancedToken'

const { t } = useI18n()

const emit = defineEmits<{ (e: 'close'): void; (e: 'created'): void }>()

const name = ref('')
const description = ref('')
const defaultPriority = ref<string | number>('')
const submitting = ref(false)
const error = ref('')

const nameError = ref('')

const createdToken = ref('')


let disposed = false
const { copied, copyText, clearCopyFeedback } = useCopyFeedback({
  isCurrent: () => !disposed,
  errorTitle: () => t('applications.copyTokenError'),
  clearOnError: true
})


const parsePriority = (raw: string | number): number | undefined => {
  if (raw === '') return undefined
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : undefined
}

const onClose = () => {

  disposed = true
  clearCopyFeedback()
  emit('close')
}


const copyCreatedToken = (): void => {
  if (createdToken.value) void copyText(createdToken.value)
}


const invalidateSession = (): void => {
  createdToken.value = ''
  clearCopyFeedback()
}
const unsubscribeSessionChanges = authService.subscribeSessionChanges(invalidateSession)
const onStorageChange = (event: StorageEvent): void => {

  if (event.key === null || event.key === clientTokenStorageKey()) invalidateSession()
}
onMounted(() => window.addEventListener('storage', onStorageChange))

const onSubmit = async () => {
  if (disposed || submitting.value || createdToken.value) return
  error.value = ''
  nameError.value = ''
  const trimmedName = name.value.trim()
  if (!trimmedName) {
    nameError.value = t('createApplication.nameRequired')
    return
  }
  submitting.value = true

  const capturedSession = authService.getSessionRevision()
  const capturedClientToken = authService.getClientCredentialForRevocation()
  try {
    const res = await applicationApi.createApplication({
      name: trimmedName,
      description: description.value.trim() || undefined,
      defaultPriority: parsePriority(defaultPriority.value),
    })
    const sessionChanged =
      authService.getSessionRevision() !== capturedSession ||
      authService.getClientCredentialForRevocation() !== capturedClientToken
    if (disposed || sessionChanged) return

    emit('created')

    const token: unknown = res.data?.token
    if (typeof token !== 'string' || token.trim().length === 0 || (isEnhancedTokenForm(token) && derivePublicForm(token) === null)) {
      showError(new Error('invalid create token response'), t('createApplication.invalidTokenResponse'))
      onClose()
      return
    }


    let stored = true
    try {
      authService.setAppToken(res.data.id, token)
    } catch (err) {
      console.error('Failed to persist created app token:', err)
      stored = false
    }
    createdToken.value = token
    if (!stored) {
      showError(new Error('app token storage failed'), t('applications.tokenStorageError'))
    }
  } catch (e: any) {
    if (disposed || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    error.value = e?.errorDescription || t('createApplication.createError')
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => {
  disposed = true
  unsubscribeSessionChanges()
  window.removeEventListener('storage', onStorageChange)
  clearCopyFeedback()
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

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.token-reveal {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.token-label {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}


.token-value {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  background-color: var(--paper-sunken);
}

.token {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
  color: var(--ink-1);
}

.token-hint {
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line-1);
  border-left: 3px solid var(--tone-warning);
  border-radius: var(--radius-sm);
  background-color: var(--tone-warning-bg);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
  color: var(--tone-warning-text);
}
</style>

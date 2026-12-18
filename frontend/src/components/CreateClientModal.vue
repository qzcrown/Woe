<template>
  <BaseModal @close="onClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ createdToken ? t('clients.createdEyebrow') : t('clients.createEyebrow') }}</p>
        <h2 class="modal-title">{{ createdToken ? t('clients.createdTitle') : t('clients.createTitle') }}</h2>
      </div>
    </template>

    <form v-if="!createdToken" class="form" @submit.prevent="onSubmit">
      <UiField :label="t('clients.name')" :error="nameError">
        <UiInput v-model="name" type="text" required :placeholder="t('clients.placeholder.name')" />
      </UiField>
      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>


    <div v-else class="token-reveal">
      <p class="token-label">{{ t('clients.tokenLabel') }}</p>
      <div class="token-value">
        <code class="token">{{ createdToken }}</code>
        <UiIconButton
          class="copy"
          variant="secondary"
          size="sm"
          :label="copied ? t('clients.tokenCopied') : t('clients.copyToken')"
          :title="copied ? t('clients.tokenCopied') : t('clients.copyToken')"
          @click="copyCreatedToken"
        >
          <Check v-if="copied" :size="14" aria-hidden="true" />
          <Copy v-else :size="14" aria-hidden="true" />
        </UiIconButton>
      </div>
      <p class="token-hint">{{ t('clients.tokenHint') }}</p>
    </div>

    <template #footer>
      <template v-if="!createdToken">
        <UiButton variant="secondary" :disabled="submitting" @click="onClose">
          {{ t('common.cancel') }}
        </UiButton>
        <UiButton class="primary" variant="accent" :disabled="submitting || !name" @click="onSubmit">
          {{ submitting ? t('clients.creating') : t('common.create') }}
        </UiButton>
      </template>
      <UiButton v-else class="done" variant="accent" @click="onClose">
        {{ t('clients.done') }}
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
import { clientApi } from '@/services/api'
import { authService, clientTokenStorageKey } from '@/services/auth'
import { showError } from '@/utils/errorHandler'
import { useCopyFeedback } from '@/composables/useCopyFeedback'
import { derivePublicForm, isEnhancedTokenForm } from '@/utils/enhancedToken'

const { t } = useI18n()

const emit = defineEmits<{ (e: 'close'): void; (e: 'created'): void }>()

const name = ref('')
const submitting = ref(false)
const error = ref('')

const nameError = ref('')


const createdToken = ref('')


let disposed = false

let closeEmitted = false

const ownerSession = authService.getSessionRevision()
const ownerClientToken = authService.getClientCredentialForRevocation()

const { copied, copyText, clearCopyFeedback } = useCopyFeedback({
  isCurrent: () => ensureOwnerSession(),
  errorTitle: () => t('clients.copyTokenError'),
  clearOnError: true,
  onExpiry: () => ensureOwnerSession()
})

const onClose = (): void => {

  disposed = true
  createdToken.value = ''
  name.value = ''
  error.value = ''
  nameError.value = ''
  clearCopyFeedback()
  if (closeEmitted) return
  closeEmitted = true
  emit('close')
}


const ensureOwnerSession = (): boolean => {
  if (disposed) return false
  if (ownerSession !== authService.getSessionRevision() ||
      ownerClientToken !== authService.getClientCredentialForRevocation()) {
    onClose()
    return false
  }
  return true
}


const copyCreatedToken = (): void => {
  if (createdToken.value) void copyText(createdToken.value)
}




const unsubscribeSessionChanges = authService.subscribeSessionChanges(onClose)
const onStorageChange = (event: StorageEvent): void => {

  if (event.key === null || event.key === clientTokenStorageKey()) onClose()
}
onMounted(() => window.addEventListener('storage', onStorageChange))

const onSubmit = async (): Promise<void> => {
  if (!ensureOwnerSession() || submitting.value || createdToken.value) return
  error.value = ''
  nameError.value = ''
  const trimmedName = name.value.trim()
  if (!trimmedName) {
    nameError.value = t('clients.nameRequired')
    return
  }
  submitting.value = true
  try {
    const res = await clientApi.createClient({ name: trimmedName })
    if (!ensureOwnerSession()) return

    emit('created')
    if (!ensureOwnerSession()) return


    const token: unknown = res.data?.token
    if (typeof token !== 'string' || token.trim().length === 0 ||
        (isEnhancedTokenForm(token) && derivePublicForm(token) === null)) {
      showError(new Error('invalid create token response'), t('clients.invalidTokenResponse'))
      onClose()
      return
    }

    createdToken.value = token
  } catch (e: any) {
    if (!ensureOwnerSession()) return
    error.value = e?.errorDescription || t('clients.createError')
  } finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => {
  disposed = true
  createdToken.value = ''
  name.value = ''
  error.value = ''
  nameError.value = ''
  clearCopyFeedback()
  unsubscribeSessionChanges()
  window.removeEventListener('storage', onStorageChange)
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

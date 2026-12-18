<template>
  <BaseModal class="regenerated-token-modal" @close="close">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ t('createApplication.tokenLabel') }}</p>
        <h2 class="modal-title">{{ t('applications.regenerated') }}</h2>
      </div>
    </template>

    <div class="token-reveal">
      <div class="token-value">
        <code class="token">{{ token }}</code>
        <UiIconButton
          class="copy"
          variant="secondary"
          size="sm"
          :label="copied ? t('createApplication.tokenCopied') : t('createApplication.copyToken')"
          :title="copied ? t('createApplication.tokenCopied') : t('createApplication.copyToken')"
          @click="copyToken"
        >
          <Check v-if="copied" :size="14" aria-hidden="true" />
          <Copy v-else :size="14" aria-hidden="true" />
        </UiIconButton>
      </div>
      <p class="token-hint">{{ t('createApplication.tokenHint') }}</p>
    </div>

    <template #footer>
      <UiButton class="done" variant="accent" @click="close">{{ t('createApplication.done') }}</UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, Copy } from '@lucide/vue'
import BaseModal from './BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiIconButton from '@/components/ui/UiIconButton.vue'
import { authService } from '@/services/auth'
import { useCopyFeedback } from '@/composables/useCopyFeedback'

const props = defineProps<{ token: string }>()
const emit = defineEmits<{ (event: 'close'): void }>()
const { t } = useI18n()
const sessionRevision = authService.getSessionRevision()
const clientToken = authService.getClientCredentialForRevocation()
let disposed = false
const { copied, copyText, clearCopyFeedback } = useCopyFeedback({
  isCurrent: (text) => !disposed && text === props.token &&
    sessionRevision === authService.getSessionRevision() &&
    clientToken === authService.getClientCredentialForRevocation(),
  errorTitle: () => t('applications.copyTokenError'),
  clearOnError: true
})

const copyToken = (): void => {
  void copyText(props.token)
}
const close = (): void => {
  disposed = true
  clearCopyFeedback()
  emit('close')
}
onBeforeUnmount(() => {
  disposed = true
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

.token-reveal {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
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

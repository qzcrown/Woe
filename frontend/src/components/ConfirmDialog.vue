<template>
  <Transition name="confirm-dialog">
    <BaseModal
      v-if="visible"
      class="confirm-dialog-shell"
      max-width="420px"
      :z-index="2000"
      hide-close
      @close="handleOverlayClick"
    >
      <template #title>
        <div class="confirm-dialog-header">
          <div class="icon-disc" :class="`is-${tone}`">
            <svg v-if="tone === 'warning'" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"></circle>
            </svg>
            <svg v-else-if="tone === 'danger'" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
            <svg v-else-if="tone === 'success'" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="9 12 12 15 16 10"></polyline>
            </svg>
            <svg v-else class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </div>
          <h3 class="confirm-dialog-title">{{ title || defaultTitle }}</h3>
        </div>
      </template>

      <div class="confirm-dialog-body">
        <p class="confirm-dialog-message">{{ message }}</p>
      </div>

      <template #footer>
        <div class="confirm-dialog-footer" :class="{ 'is-alert': isAlert }">
          <button
            v-if="!isAlert"
            type="button"
            class="btn btn-secondary"
            :disabled="loading"
            @click="handleCancel"
          >
            {{ displayCancelText }}
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :class="confirmTypeClass"
            :disabled="loading"
            :aria-busy="loading ? 'true' : undefined"
            @click="handleConfirm"
          >
            <LoadingSpinner v-if="loading" class="btn-spinner" size="small" variant="dots" />
            <span v-else>{{ displayConfirmText }}</span>
          </button>
        </div>
      </template>
    </BaseModal>
  </Transition>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import LoadingSpinner from './LoadingSpinner.vue'





interface Props {
  visible: boolean
  mode?: 'confirm' | 'alert'
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  type?: 'info' | 'warning' | 'danger' | 'success' | 'error'
  loading?: boolean
  closeOnOverlayClick?: boolean
}

interface Emits {
  (e: 'confirm'): void
  (e: 'cancel'): void
}

const props = withDefaults(defineProps<Props>(), {
  mode: 'confirm',
  title: '',
  confirmText: '',
  cancelText: '',
  type: 'info',
  loading: false,
  closeOnOverlayClick: true
})

const emit = defineEmits<Emits>()
const { t } = useI18n()

const isAlert = computed(() => props.mode === 'alert')


const tone = computed(() => {
  if (props.type === 'warning') return 'warning'
  if (props.type === 'danger' || props.type === 'error') return 'danger'
  if (props.type === 'success') return 'success'
  return 'info'
})


const defaultTitle = computed(() => {
  if (!isAlert.value) return ''
  switch (props.type) {
    case 'success':
      return t('common.alert.typeSuccess')
    case 'error':
      return t('common.alert.typeError')
    case 'warning':
      return t('common.alert.typeWarning')
    default:
      return t('common.alert.typeInfo')
  }
})

const displayCancelText = computed(() =>
  props.cancelText || t('common.confirmDialog.cancelButton')
)

const displayConfirmText = computed(() => {
  if (props.confirmText) return props.confirmText
  return isAlert.value
    ? t('common.alert.confirmButton')
    : t('common.confirmDialog.confirmButton')
})


const confirmTypeClass = computed(() => {
  if (props.type === 'warning') return 'btn-warning'
  if (props.type === 'danger' || props.type === 'error') return 'btn-danger'
  if (props.type === 'success') return 'btn-success'
  return ''
})

const handleConfirm = () => {
  emit('confirm')
}

const handleCancel = () => {
  emit('cancel')
}


const handleOverlayClick = () => {
  if (!props.closeOnOverlayClick) return
  if (isAlert.value) {
    handleConfirm()
  } else if (!props.loading) {
    handleCancel()
  }
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
  }
})
</script>

<style scoped>

.confirm-dialog-shell {
  --modal-backdrop-padding: var(--space-4);
  --modal-header-padding: 0;
  --modal-header-border: none;
  --modal-body-padding: 0;
  --modal-footer-padding: 0;
  --modal-footer-border: none;
  --modal-footer-bg: transparent;
}

.confirm-dialog-header {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-6) var(--space-6) var(--space-3);
}


.icon-disc {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 1px solid var(--line-1);
  border-radius: var(--radius-pill);
  background-color: var(--tone-info-bg);
  color: var(--tone-info);
}

.icon-disc.is-warning {
  background-color: var(--tone-warning-bg);
  color: var(--tone-warning);
}

.icon-disc.is-danger {
  background-color: var(--tone-danger-bg);
  color: var(--tone-danger);
}

.icon-disc.is-success {
  background-color: var(--tone-success-bg);
  color: var(--tone-success);
}

.icon {
  width: 24px;
  height: 24px;
}

.confirm-dialog-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
  text-align: center;
}

.confirm-dialog-body {
  padding: 0 var(--space-6) var(--space-6);
}

.confirm-dialog-message {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  color: var(--ink-2);
  text-align: center;
}


.confirm-dialog-footer {
  flex: 1;
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--line-1);
  background-color: var(--paper-sunken);
}

.confirm-dialog-footer .btn {
  flex: 1;
  min-height: 40px;
}


.confirm-dialog-footer.is-alert {
  justify-content: center;
}

.confirm-dialog-footer.is-alert .btn {
  flex: 0 0 auto;
  min-width: 120px;
  padding: 0 var(--space-8);
}



.confirm-dialog-footer .btn-warning {
  background-color: var(--tone-warning-strong);
  border-color: var(--tone-warning-strong);
  color: var(--color-text-inverse);
}

.confirm-dialog-footer .btn-warning:hover:not(:disabled) {
  background-color: var(--tone-warning-strong-hover);
  border-color: var(--tone-warning-strong-hover);
}

.confirm-dialog-footer .btn-danger {
  background-color: var(--tone-danger);
  border-color: var(--tone-danger);
  color: var(--color-text-inverse);
}

.confirm-dialog-footer .btn-danger:hover:not(:disabled) {
  background-color: var(--color-error-hover);
  border-color: var(--color-error-hover);
}

.confirm-dialog-footer .btn-success {
  background-color: var(--tone-success);
  border-color: var(--tone-success);
  color: var(--color-text-inverse);
}

.confirm-dialog-footer .btn-success:hover:not(:disabled) {
  background-color: var(--color-success-hover);
  border-color: var(--color-success-hover);
}


.confirm-dialog-enter-active,
.confirm-dialog-leave-active {
  transition: opacity 0.2s ease;
}

.confirm-dialog-enter-from,
.confirm-dialog-leave-to {
  opacity: 0;
}

.confirm-dialog-enter-active :deep(.modal-container),
.confirm-dialog-leave-active :deep(.modal-container) {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.confirm-dialog-enter-from :deep(.modal-container),
.confirm-dialog-leave-to :deep(.modal-container) {
  transform: scale(0.95);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .confirm-dialog-enter-active,
  .confirm-dialog-leave-active,
  .confirm-dialog-enter-active :deep(.modal-container),
  .confirm-dialog-leave-active :deep(.modal-container) {
    transition: none;
  }
}

@media (max-width: 640px) {
  .confirm-dialog-footer {
    flex-direction: column;
  }

  .confirm-dialog-footer .btn {
    width: 100%;
  }
}
</style>

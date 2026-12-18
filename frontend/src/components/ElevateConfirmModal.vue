<template>
  <Transition name="elevate-modal">
    <BaseModal
      v-if="visible"
      class="elevate-modal-shell"
      max-width="420px"
      :z-index="2000"
      hide-close
      @close="handleOverlayClick"
    >
      <template #title>
        <div class="elevate-modal-header">
          <div class="icon-disc" :class="mode === 'password' ? 'is-info' : 'is-warning'">
            <svg v-if="mode === 'password'" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <svg v-else class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"></circle>
            </svg>
          </div>
          <h3 v-if="mode === 'password'" class="elevate-modal-title">{{ t('elevate.title') }}</h3>
        </div>
      </template>

      <div class="elevate-modal-body">
        <p v-if="mode === 'password'" class="elevate-modal-message">{{ t('elevate.message') }}</p>
        <p v-else class="elevate-modal-message">{{ t(messageKey) }}</p>

        <template v-if="mode === 'password'">
          <UiField :label="t('elevate.passwordLabel')">
            <UiInput
              ref="passwordInput"
              v-model="password"
              type="password"
              autocomplete="current-password"
              :disabled="loading"
              :invalid="!!error"
              @keyup.enter="handleSubmit"
            />
          </UiField>
          <p v-if="error" class="elevate-modal-error" role="alert">
            {{ error === 'wrongPassword' ? t('elevate.wrongPassword') : t('elevate.requestFailed') }}
          </p>
        </template>
      </div>

      <template #footer>
        <div class="elevate-modal-footer">
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="loading"
            @click="handleCancel"
          >
            {{ t('elevate.cancel') }}
          </button>
          <button
            v-if="mode === 'password'"
            type="button"
            class="btn btn-primary"
            :disabled="loading || password.length === 0"
            :aria-busy="loading ? 'true' : undefined"
            @click="handleSubmit"
          >
            <LoadingSpinner v-if="loading" class="btn-spinner" size="small" variant="dots" />
            <span v-else>{{ t('elevate.confirm') }}</span>
          </button>
        </div>
      </template>
    </BaseModal>
  </Transition>
</template>

<script setup lang="ts">
import { nextTick, ref, watch, type ComponentPublicInstance } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import LoadingSpinner from './LoadingSpinner.vue'
import UiField from './ui/UiField.vue'
import UiInput from './ui/UiInput.vue'
import type { ElevationMessageKey, ElevationModalError } from '@/composables/useElevatedAction'

interface Props {
  visible: boolean

  flowId?: number

  mode?: 'password' | 'message'
  loading?: boolean
  error?: ElevationModalError | null

  messageKey?: ElevationMessageKey
  closeOnOverlayClick?: boolean
}

interface Emits {
  (e: 'confirm', password: string): void
  (e: 'cancel'): void
}

const props = withDefaults(defineProps<Props>(), {
  flowId: 0,
  mode: 'password',
  loading: false,
  error: null,
  messageKey: 'elevate.relogin',
  closeOnOverlayClick: true
})

const emit = defineEmits<Emits>()

const { t } = useI18n()

const password = ref('')
const passwordInput = ref<ComponentPublicInstance | null>(null)


const getPasswordElement = (): HTMLInputElement | null =>
  (passwordInput.value?.$el as HTMLInputElement | null) ?? null




watch(
  [() => props.visible && props.mode === 'password', () => props.flowId],
  ([passwordSessionActive]) => {
    if (passwordSessionActive) {
      password.value = ''
      nextTick(() => getPasswordElement()?.focus())
    }
  }
)


watch(
  () => props.visible,
  (visible) => {
    document.body.style.overflow = visible ? 'hidden' : ''
  }
)




watch(
  [() => props.error, () => props.loading],
  ([error, loading]) => {
    if (error && !loading && props.visible && props.mode === 'password') {
      nextTick(() => {
        const element = getPasswordElement()
        element?.focus()
        element?.select()
      })
    }
  }
)

const handleSubmit = () => {
  if (props.loading || props.mode !== 'password' || password.value.length === 0) return
  emit('confirm', password.value)
}

const handleCancel = () => {
  if (props.loading) return
  emit('cancel')
}


const handleOverlayClick = () => {
  if (props.closeOnOverlayClick && !props.loading) {
    handleCancel()
  }
}
</script>

<style scoped>

.elevate-modal-shell {
  --modal-backdrop-padding: var(--space-4);
  --modal-header-padding: 0;
  --modal-header-border: none;
  --modal-body-padding: 0;
  --modal-footer-padding: 0;
  --modal-footer-border: none;
  --modal-footer-bg: transparent;
}

.elevate-modal-header {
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

.icon {
  width: 24px;
  height: 24px;
}

.elevate-modal-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
  text-align: center;
}

.elevate-modal-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: 0 var(--space-6) var(--space-6);
}

.elevate-modal-message {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  color: var(--ink-2);
  text-align: center;
}


.elevate-modal-error {
  margin: 0;
  padding: var(--space-3);
  border: 1px solid var(--line-1);
  border-left: 3px solid var(--tone-danger);
  border-radius: var(--radius-sm);
  background-color: var(--tone-danger-bg);
  color: var(--tone-danger-text);
  font-size: var(--text-xs);
  font-weight: 500;
  text-align: center;
}

.elevate-modal-footer {
  flex: 1;
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--line-1);
  background-color: var(--paper-sunken);
}

.elevate-modal-footer .btn {
  flex: 1;
  min-height: 40px;
}


.elevate-modal-enter-active,
.elevate-modal-leave-active {
  transition: opacity 0.2s ease;
}

.elevate-modal-enter-from,
.elevate-modal-leave-to {
  opacity: 0;
}

.elevate-modal-enter-active :deep(.modal-container),
.elevate-modal-leave-active :deep(.modal-container) {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.elevate-modal-enter-from :deep(.modal-container),
.elevate-modal-leave-to :deep(.modal-container) {
  transform: scale(0.95);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .elevate-modal-enter-active,
  .elevate-modal-leave-active,
  .elevate-modal-enter-active :deep(.modal-container),
  .elevate-modal-leave-active :deep(.modal-container) {
    transition: none;
  }
}

@media (max-width: 640px) {
  .elevate-modal-footer {
    flex-direction: column;
  }

  .elevate-modal-footer .btn {
    width: 100%;
  }
}
</style>

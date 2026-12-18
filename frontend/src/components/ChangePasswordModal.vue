<template>
  <BaseModal @close="onClose">
    <template #title>
      <h2 class="modal-title">{{ t('users.changePassword') }}</h2>
    </template>
    <form @submit.prevent="onSubmit" class="form">

      <label class="field">
        <span class="label">{{ t('users.newPassword') }}</span>
        <input
          v-model="newPassword"
          class="input"
          type="password"
          required
          :placeholder="t('users.placeholder.newPassword')"
          @input="onPasswordInput"
        />
        <div v-if="newPassword && passwordValidation" class="password-feedback">

          <div class="strength-bar">
            <div
              class="strength-fill"
              :class="`strength-${passwordValidation.strength}`"
              :style="{ width: `${passwordValidation.score}%` }"
            ></div>
          </div>
          <div class="strength-text" :class="`strength-${passwordValidation.strength}`">
            {{ strengthText }} ({{ passwordValidation.score }}/100)
          </div>
          <ul v-if="passwordValidation.errors.length > 0" class="error-list">
            <li v-for="(err, idx) in passwordValidation.errors" :key="idx">{{ err }}</li>
          </ul>
        </div>
      </label>


      <label class="field">
        <span class="label">{{ t('users.confirmPassword') }}</span>
        <input
          v-model="confirmPassword"
          class="input"
          type="password"
          required
          :placeholder="t('users.placeholder.confirmPassword')"
        />
        <span v-if="confirmPassword && newPassword !== confirmPassword" class="error-text">
          {{ t('users.passwordMismatch') }}
        </span>
      </label>

      <p v-if="error" class="error banner banner-danger" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button class="btn btn-secondary" @click="onClose" :disabled="submitting">{{ t('common.cancel') }}</button>
      <button
        class="btn primary btn-primary"
        @click="onSubmit"
        :disabled="submitting || !newPassword || !confirmPassword || !isFormValid"
      >
        {{ submitting ? t('users.updating') : t('common.save') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import { userApi } from '@/services/api'
import { useElevatedAction, isElevationCancelled, isElevationSessionChanged } from '@/composables/useElevatedAction'
import {
  validatePassword,
  getPasswordStrengthText,
  PasswordPolicies,
  type PasswordValidationResult
} from '@/utils/passwordValidator'

const emit = defineEmits<{ (e: 'close'): void; (e: 'updated'): void }>()

const { t } = useI18n()
const { withElevation } = useElevatedAction()
const newPassword = ref('')
const confirmPassword = ref('')
const passwordValidation = ref<PasswordValidationResult | null>(null)
const submitting = ref(false)
const error = ref('')

const isPasswordValid = computed(() => {
  return passwordValidation.value?.isValid ?? false
})

const isFormValid = computed(() => {
  return isPasswordValid.value && newPassword.value === confirmPassword.value
})

const strengthText = computed(() => {
  if (!passwordValidation.value) return ''
  return getPasswordStrengthText(passwordValidation.value.strength)
})

const onPasswordInput = () => {
  if (newPassword.value) {
    passwordValidation.value = validatePassword(newPassword.value, PasswordPolicies.standard)
  } else {
    passwordValidation.value = null
  }
}

const onClose = () => emit('close')

const onSubmit = async () => {
  error.value = ''

  if (!newPassword.value || !confirmPassword.value) {
    error.value = t('users.fieldRequired', { field: t('common.password') })
    return
  }

  if (newPassword.value !== confirmPassword.value) {
    error.value = t('users.passwordMismatch')
    return
  }

  const validation = validatePassword(newPassword.value, PasswordPolicies.standard)
  if (!validation.isValid) {
    error.value = validation.errors[0]
    return
  }

  submitting.value = true
  try {

    await withElevation(() =>
      userApi.updateCurrentUserPassword({
        pass: newPassword.value
      })
    )
    emit('updated')
    emit('close')
  } catch (e: any) {
    if (isElevationSessionChanged(e)) {

      error.value = t('elevate.sessionChanged')
    } else if (!isElevationCancelled(e)) {
      error.value = e?.errorDescription || t('users.updatePasswordError')
    }
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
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

.password-feedback {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-top: var(--space-1);
}

.strength-bar {
  width: 100%;
  height: 4px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background-color: var(--paper-active);
}

.strength-fill {
  height: 100%;
  transition: width 0.3s ease, background-color 0.3s ease;
}

.strength-text {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  font-weight: 500;
}


.strength-weak {
  color: var(--tone-danger-text);
}

.strength-medium {
  color: var(--tone-warning-text);
}

.strength-strong {
  color: var(--tone-success-text);
}

.strength-fill.strength-weak {
  background-color: var(--tone-danger);
}

.strength-fill.strength-medium {
  background-color: var(--tone-warning);
}

.strength-fill.strength-strong {
  background-color: var(--tone-success);
}

.error-list {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--text-xs);
  color: var(--tone-danger-text);
}

.error-list li {
  padding: 2px 0;
}

.error-list li::before {
  content: '• ';
  margin-right: var(--space-1);
}

.banner {
  margin: 0;
  padding: var(--space-3);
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
</style>

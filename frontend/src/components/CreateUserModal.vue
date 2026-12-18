<template>
  <BaseModal @close="onClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ t('users.createEyebrow') }}</p>
        <h2 class="modal-title">{{ t('users.create') }}</h2>
      </div>
    </template>

    <form class="form" @submit.prevent="onSubmit">
      <UiField :label="t('common.username')">
        <UiInput v-model="name" type="text" required :placeholder="t('users.placeholder.name')" />
      </UiField>

      <UiField :label="t('users.nickname')">
        <UiInput v-model="nickname" type="text" required :placeholder="t('users.placeholder.nickname')" />
      </UiField>

      <UiField :label="t('users.email')" :error="emailError">
        <UiInput
          v-model="email"
          type="email"
          required
          :placeholder="t('users.placeholder.email')"
          @blur="validateEmail"
        />
      </UiField>

      <UiField :label="t('users.description')">
        <UiTextarea v-model="description" :placeholder="t('users.placeholder.description')" rows="3" />
      </UiField>

      <UiField :label="t('common.password')">
        <UiInput
          v-model="pass"
          type="password"
          required
          :placeholder="t('users.placeholder.password')"
          @input="onPasswordInput"
        />
        <div v-if="pass && passwordValidation" class="password-feedback">
          <div class="strength-bar">
            <div
              class="strength-fill"
              :class="`strength-${passwordValidation.strength}`"
              :style="{ width: `${passwordValidation.score}%` }"
            ></div>
          </div>
          <p class="strength-text" :class="`strength-${passwordValidation.strength}`">
            {{ strengthText }} ({{ passwordValidation.score }}/100)
          </p>
          <ul v-if="passwordValidation.errors.length > 0" class="error-list">
            <li v-for="(err, idx) in passwordValidation.errors" :key="idx">{{ err }}</li>
          </ul>
        </div>
      </UiField>

      <UiField v-if="canSetAdmin" :label="t('users.administrator_label')">
        <UiSwitch v-model="admin" />
      </UiField>

      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>

    <template #footer>
      <UiButton variant="secondary" :disabled="submitting" @click="onClose">
        {{ t('common.cancel') }}
      </UiButton>
      <UiButton
        class="primary"
        variant="accent"
        :disabled="submitting || !name || !nickname || !email || !pass || !isPasswordValid || !!emailError"
        @click="onSubmit"
      >
        {{ submitting ? t('users.creating') : t('common.add') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSwitch from '@/components/ui/UiSwitch.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import { userApi } from '@/services/api'
import { withElevationRetry } from '@/services/auth'
import { isElevationCancelled } from '@/composables/useElevatedAction'
import { useAuthStore } from '@/stores/auth'
import {
  validatePassword,
  getPasswordStrengthText,
  PasswordPolicies,
  type PasswordValidationResult
} from '@/utils/passwordValidator'

const emit = defineEmits<{ (e: 'close'): void; (e: 'created'): void }>()

const { t } = useI18n()
const authStore = useAuthStore()
const name = ref('')
const nickname = ref('')
const email = ref('')
const description = ref('')
const pass = ref('')
const admin = ref(false)
const submitting = ref(false)
const error = ref('')
const emailError = ref('')
const passwordValidation = ref<PasswordValidationResult | null>(null)

const canSetAdmin = computed(() => !!authStore.user?.admin)

const isPasswordValid = computed(() => {
  return passwordValidation.value?.isValid ?? false
})

const strengthText = computed(() => {
  if (!passwordValidation.value) return ''
  return getPasswordStrengthText(passwordValidation.value.strength)
})

const validateEmail = () => {
  if (!email.value) {
    emailError.value = t('users.fieldRequired', { field: t('users.email') })
    return false
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email.value)) {
    emailError.value = t('users.emailInvalid')
    return false
  }
  emailError.value = ''
  return true
}

const onPasswordInput = () => {
  if (pass.value) {
    passwordValidation.value = validatePassword(pass.value, {
      ...PasswordPolicies.standard,
      forbidUsername: name.value
    })
  } else {
    passwordValidation.value = null
  }
}

const onClose = () => emit('close')

const onSubmit = async () => {
  error.value = ''

  if (!name.value || !nickname.value || !email.value || !pass.value) {
    error.value = t('users.fieldRequired', { field: t('common.username') })
    return
  }

  if (!validateEmail()) {
    return
  }

  const validation = validatePassword(pass.value, {
    ...PasswordPolicies.standard,
    forbidUsername: name.value
  })

  if (!validation.isValid) {
    error.value = validation.errors[0]
    return
  }

  submitting.value = true
  try {


    await withElevationRetry(() =>
      userApi.createUser({
        name: name.value,
        nickname: nickname.value,
        email: email.value,
        description: description.value || undefined,
        pass: pass.value,
        admin: canSetAdmin.value ? admin.value : false
      })
    )
    emit('created')
    emit('close')
  } catch (e: any) {
    if (isElevationCancelled(e)) {
      error.value = ''
      return
    }
    error.value = e?.errorDescription || t('users.createError')
  } finally {
    submitting.value = false
  }
}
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


.password-feedback {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-top: var(--space-2);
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
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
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
  padding-left: var(--space-4);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
  color: var(--tone-danger-text);
}
</style>

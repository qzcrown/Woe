<template>
  <BaseModal @close="onClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ t('users.editEyebrow') }}</p>
        <h2 class="modal-title">{{ t('users.edit') }}</h2>
      </div>
    </template>

    <form class="form" @submit.prevent="onSubmit">
      <div class="avatar-section">
        <EditableAvatar
          :user="user"
          size="large"
          @upload="handleAvatarUpload"
          @delete="handleAvatarDelete"
        />
      </div>

      <UiField :label="t('common.username')">
        <UiInput v-model="name" type="text" required :placeholder="user.name" />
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

      <UiField v-if="canSetAdmin" :label="t('users.administrator_label')">
        <UiSwitch v-model="admin" />
      </UiField>

      <UiField :label="t('users.newPassword')" :hint="t('users.placeholder.passwordOptional')">
        <UiInput
          v-model="pass"
          type="password"
          :placeholder="t('users.placeholder.passwordOptional')"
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

      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>

    <template #footer>
      <UiButton variant="secondary" :disabled="submitting" @click="onClose">
        {{ t('common.cancel') }}
      </UiButton>
      <UiButton
        class="primary"
        variant="accent"
        :disabled="submitting || !name.trim() || !nickname.trim() || !email.trim() || (!!pass && !isPasswordValid) || !!emailError"
        @click="onSubmit"
      >
        {{ submitting ? t('users.updating') : t('common.save') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import EditableAvatar from './EditableAvatar.vue'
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

const props = defineProps<{
  user: any
}>()

const emit = defineEmits<{ (e: 'close'): void; (e: 'updated'): void }>()

const { t } = useI18n()
const authStore = useAuthStore()
const name = ref(props.user.name)
const nickname = ref(props.user.nickname || '')
const email = ref(props.user.email || '')
const description = ref(props.user.description || '')
const admin = ref(props.user.admin)
const pass = ref('')
const submitting = ref(false)
const error = ref('')
const emailError = ref('')
const passwordValidation = ref<PasswordValidationResult | null>(null)

const canSetAdmin = computed(() => !!authStore.user?.admin)

const isPasswordValid = computed(() => {
  return passwordValidation.value?.isValid ?? true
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

const handleAvatarUpload = async (file: File) => {
  try {
    submitting.value = true
    const response = await userApi.uploadAvatar(props.user.id, file)
    props.user.avatar = response.data.avatar
    error.value = ''
  } catch (e: any) {
    error.value = e?.errorDescription || t('users.avatarUploadError')
  } finally {
    submitting.value = false
  }
}

const handleAvatarDelete = async () => {
  try {
    submitting.value = true
    await userApi.deleteAvatar(props.user.id)
    props.user.avatar = undefined
    error.value = ''
  } catch (e: any) {
    error.value = e?.errorDescription || t('users.avatarDeleteError')
  } finally {
    submitting.value = false
  }
}

const onClose = () => emit('close')

const onSubmit = async () => {
  error.value = ''

  if (!name.value || !nickname.value || !email.value) {
    error.value = t('users.fieldRequired', { field: t('common.username') })
    return
  }

  if (!validateEmail()) {
    return
  }

  if (pass.value) {
    const validation = validatePassword(pass.value, {
      ...PasswordPolicies.standard,
      forbidUsername: name.value
    })

    if (!validation.isValid) {
      error.value = validation.errors[0]
      return
    }
  }

  submitting.value = true
  try {

    const profileChanged =
      nickname.value !== props.user.nickname ||
      email.value !== props.user.email ||
      description.value !== (props.user.description || '')

    if (profileChanged) {
      await userApi.updateProfile(props.user.id, {
        nickname: nickname.value,
        email: email.value,
        description: description.value || undefined
      })
    }


    const adminOrPassChanged =
      (canSetAdmin.value && admin.value !== props.user.admin) ||
      pass.value

    if (adminOrPassChanged) {


      await withElevationRetry(() =>
        userApi.updateUser(props.user.id, {
          name: name.value,
          admin: canSetAdmin.value ? admin.value : props.user.admin,
          ...(pass.value && { pass: pass.value })
        })
      )
    }

    emit('updated')
    emit('close')
  } catch (e: any) {
    if (isElevationCancelled(e)) {
      error.value = ''
      return
    }
    error.value = e?.errorDescription || t('users.updateError')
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

.avatar-section {
  display: flex;
  justify-content: center;
  padding-bottom: var(--space-4);
  border-bottom: 1px dashed var(--line-2);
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

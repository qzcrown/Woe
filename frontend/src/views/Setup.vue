<template>
  <div class="auth-page">
    <UiCard class="auth-slip" ticket>
      <template #header>
        <div class="slip-brand">
          <span class="monogram" aria-hidden="true">W</span>
          <div class="slip-brand-text">
            <p class="slip-eyebrow">{{ $t('setup.eyebrow') }}</p>
            <h1 class="slip-title">{{ $t('setup.title') }}</h1>
          </div>
          <span class="slip-stamp">{{ $t('setup.stamp') }}</span>
        </div>
      </template>

      <p class="slip-lede">{{ $t('setup.subtitle') }}</p>

      <form class="slip-form" @submit.prevent="submit">
        <UiField>
          <label class="label" for="initUser">{{ $t('setup.initTokenUsername') }}</label>
          <UiInput
            id="initUser"
            v-model="initUser"
            type="text"
            required
            :disabled="loading"
            :placeholder="$t('setup.initTokenUsername')"
          />
        </UiField>

        <UiField>
          <label class="label" for="initPass">{{ $t('setup.initTokenPassword') }}</label>
          <UiInput
            id="initPass"
            v-model="initPass"
            type="password"
            required
            :disabled="loading"
            :placeholder="$t('setup.initTokenPassword')"
          />
        </UiField>

        <hr class="ds-perforation" />

        <UiField>
          <label class="label" for="name">{{ $t('setup.adminUser') }}</label>
          <UiInput
            id="name"
            v-model="name"
            type="text"
            required
            :disabled="loading"
            :placeholder="$t('common.username')"
          />
        </UiField>

        <UiField>
          <label class="label" for="pass">{{ $t('common.password') }}</label>
          <UiInput
            id="pass"
            v-model="pass"
            type="password"
            required
            :disabled="loading"
            :placeholder="$t('setup.adminPassword')"
          />
        </UiField>

        <UiField>
          <label class="label" for="confirm">{{ $t('setup.confirmPassword') }}</label>
          <UiInput
            id="confirm"
            v-model="confirm"
            type="password"
            required
            :disabled="loading"
            :placeholder="$t('setup.confirmPassword')"
          />
        </UiField>

        <p v-if="error" class="banner banner-danger" role="alert">{{ error }}</p>
        <p v-if="success" class="banner banner-success" role="status">{{ $t('setup.success') }}</p>

        <UiButton type="submit" :loading="loading" block>
          {{ loading ? $t('common.loading') : $t('setup.submit') }}
        </UiButton>
      </form>
    </UiCard>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import api from '@/services/api'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'

const router = useRouter()
const { t } = useI18n()
const name = ref('')
const pass = ref('')
const confirm = ref('')
const loading = ref(false)
const error = ref('')
const success = ref(false)
const initUser = ref('')
const initPass = ref('')

const submit = async () => {
  error.value = ''
  success.value = false
  if (pass.value !== confirm.value) {
    error.value = t('setup.error.passwordMismatch')
    return
  }
  if (pass.value.length < 8) {
    error.value = t('setup.error.passwordTooShort')
    return
  }
  loading.value = true
  try {
    await api.post('/init/admin', { name: name.value, pass: pass.value }, { auth: { username: initUser.value, password: initPass.value } })
    success.value = true
    setTimeout(() => router.push('/login'), 1200)
  } catch (e: any) {
    error.value = e?.message || t('setup.error.initializationFailed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>

.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6) var(--space-4);
}

.auth-slip {
  width: 100%;
  max-width: 460px;
  box-shadow: var(--shadow-lg);
}

.slip-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
}

.monogram {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background-color: var(--accent);
  color: var(--on-accent);
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: 700;
  line-height: 1;
}

.slip-brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.slip-eyebrow {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.slip-title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: 600;
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
}


.slip-stamp {
  margin-left: auto;
  padding: 2px var(--space-2);
  border: 1px solid var(--accent);
  border-radius: var(--radius-xs);
  color: var(--accent-strong);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  white-space: nowrap;
  transform: rotate(4deg);
}

.slip-lede {
  margin: 0 0 var(--space-4);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  color: var(--ink-3);
}

.slip-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.slip-form .ds-perforation {
  margin: 0;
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

.banner-success {
  background-color: var(--tone-success-bg);
  border-left-color: var(--tone-success);
  color: var(--tone-success-text);
}

@media (max-width: 480px) {
  .slip-stamp {
    display: none;
  }
}
</style>

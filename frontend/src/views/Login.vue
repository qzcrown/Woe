<template>
  <div class="auth-page">
    <UiCard class="auth-slip" ticket>
      <template #header>
        <div class="slip-brand">
          <span class="monogram" aria-hidden="true">W</span>
          <div class="slip-brand-text">
            <p class="slip-eyebrow">{{ $t('login.brandEyebrow') }}</p>
            <h1 class="slip-title">{{ $t('login.title') }}</h1>
          </div>
          <span class="slip-stamp">{{ $t('login.selfHosted') }}</span>
        </div>
      </template>

      <form class="slip-form" @submit.prevent="handleLogin">
        <UiField>
          <label class="label" for="username">{{ $t('common.username') }}</label>
          <UiInput
            id="username"
            v-model="username"
            type="text"
            required
            :disabled="loading"
            :placeholder="$t('login.usernamePlaceholder')"
          />
        </UiField>

        <UiField>
          <label class="label" for="password">{{ $t('common.password') }}</label>
          <UiInput
            id="password"
            v-model="password"
            type="password"
            required
            :disabled="loading"
            :placeholder="$t('login.passwordPlaceholder')"
          />
        </UiField>

        <p v-if="error" class="banner banner-danger" role="alert">
          {{ error }}
        </p>

        <UiButton type="submit" :loading="loading" block>
          {{ loading ? $t('login.loggingIn') : $t('common.login') }}
        </UiButton>
      </form>

      <template #footer>
        <p class="slip-foot">{{ $t('login.brandFoot') }}</p>
      </template>
    </UiCard>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from 'vue-i18n'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'

const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()

const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

const handleLogin = async () => {
  loading.value = true
  error.value = ''

  try {
    const success = await authStore.login(username.value, password.value)

    if (success) {
      router.push('/')
    } else {
      error.value = t('login.error.invalidCredentials')
    }
  } catch (err: any) {
    if (err?.responseData?.errorCode === 403) {
      error.value = t('login.error.systemNotInitialized')
    } else {
      error.value = t('login.error.loginFailed')
    }
    console.error('Login error:', err)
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
  max-width: 420px;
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

.slip-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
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

.slip-foot {
  margin: 0 auto 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

@media (max-width: 480px) {
  .slip-stamp {
    display: none;
  }
}
</style>

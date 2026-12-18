<template>
  <section class="notification-settings card card-ticket">
    <header class="card-header">
      <div class="card-header-text">
        <p class="ds-eyebrow">{{ $t('notificationSettings.eyebrow') }}</p>
        <h2 class="card-title">{{ $t('notificationSettings.title') }}</h2>
        <p class="card-subtitle">{{ $t('notificationSettings.description') }}</p>
      </div>
    </header>

    <div class="card-body">
      <div v-if="!isSupported" class="banner banner-warning">
        <TriangleAlert :size="18" aria-hidden="true" />
        <span>{{ $t('notificationSettings.notSupported') }}</span>
      </div>

      <div v-else class="settings-content">

        <div class="setting-group">
          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.permission') }}</h3>
              <p class="setting-description">{{ getPermissionDescription() }}</p>
            </div>
            <div class="setting-control">
              <UiBadge v-if="permission === 'default'" tone="warning" dot mono>
                {{ $t('notificationSettings.permissionNotRequested') }}
              </UiBadge>
              <UiBadge v-else-if="permission === 'granted'" tone="success" dot mono>
                {{ $t('notificationSettings.permissionGranted') }}
              </UiBadge>
              <UiBadge v-else tone="danger" dot mono>
                {{ $t('notificationSettings.permissionDenied') }}
              </UiBadge>
            </div>
          </div>

          <div v-if="permission === 'default'" class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.requestPermission') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.requestPermissionDescription') }}</p>
            </div>
            <div class="setting-control">
              <UiButton :disabled="requestingPermission" @click="requestPermission">
                <LoadingSpinner v-if="requestingPermission" class="btn-spinner" size="small" variant="dots" />
                <span v-else>{{ $t('notificationSettings.enableNotifications') }}</span>
              </UiButton>
            </div>
          </div>

          <div v-else-if="permission === 'denied'" class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.enableInBrowser') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.enableInBrowserDescription') }}</p>
            </div>
          </div>
        </div>


        <div v-if="permission === 'granted'" class="setting-group">
          <h3 class="group-title">{{ $t('notificationSettings.settings') }}</h3>

          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.enableNotifications') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.enableNotificationsDescription') }}</p>
            </div>
            <div class="setting-control">
              <UiSwitch
                :model-value="localSettings.enabled"
                :label="$t('notificationSettings.enableNotifications')"
                @update:model-value="setBooleanSetting('enabled', $event)"
              />
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.sound') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.soundDescription') }}</p>
            </div>
            <div class="setting-control">
              <UiSwitch
                :model-value="localSettings.sound"
                :disabled="!localSettings.enabled"
                :label="$t('notificationSettings.sound')"
                @update:model-value="setBooleanSetting('sound', $event)"
              />
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.requireInteraction') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.requireInteractionDescription') }}</p>
            </div>
            <div class="setting-control">
              <UiSwitch
                :model-value="localSettings.requireInteraction"
                :disabled="!localSettings.enabled"
                :label="$t('notificationSettings.requireInteraction')"
                @update:model-value="setBooleanSetting('requireInteraction', $event)"
              />
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.showOnlyWhenPageHidden') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.showOnlyWhenPageHiddenDescription') }}</p>
            </div>
            <div class="setting-control">
              <UiSwitch
                :model-value="localSettings.showOnlyWhenPageHidden"
                :disabled="!localSettings.enabled"
                :label="$t('notificationSettings.showOnlyWhenPageHidden')"
                @update:model-value="setBooleanSetting('showOnlyWhenPageHidden', $event)"
              />
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.priority') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.priorityDescription') }}</p>
            </div>
            <div class="setting-control">
              <select
                v-model="localSettings.priority"
                class="select priority-select"
                :disabled="!localSettings.enabled"
                :aria-label="$t('notificationSettings.priority')"
                @change="updateSettings"
              >
                <option value="all">{{ $t('notificationSettings.priorityAll') }}</option>
                <option value="high">{{ $t('notificationSettings.priorityHigh') }}</option>
                <option value="emergency">{{ $t('notificationSettings.priorityEmergency') }}</option>
              </select>
            </div>
          </div>
        </div>


        <div v-if="permission === 'granted' && localSettings.enabled" class="setting-group">
          <h3 class="group-title">{{ $t('notificationSettings.test') }}</h3>

          <div class="setting-item">
            <div class="setting-info">
              <h3 class="setting-label">{{ $t('notificationSettings.testNotification') }}</h3>
              <p class="setting-description">{{ $t('notificationSettings.testNotificationDescription') }}</p>
            </div>
            <div class="setting-control">
              <UiButton variant="secondary" :disabled="sendingTest" @click="sendTestNotification">
                <LoadingSpinner v-if="sendingTest" class="btn-spinner" size="small" variant="dots" />
                <span v-else>{{ $t('notificationSettings.sendTest') }}</span>
              </UiButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { TriangleAlert } from '@lucide/vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiSwitch from '@/components/ui/UiSwitch.vue'
import { browserNotificationService, type NotificationSettings } from '@/services/browserNotification'
import { errorHandler, showError } from '@/utils/errorHandler'

const { t } = useI18n()

const isSupported = computed(() => browserNotificationService.isNotificationSupported())
const permission = computed(() => browserNotificationService.getPermission())
const requestingPermission = ref(false)
const sendingTest = ref(false)

const localSettings = ref<NotificationSettings>({
  enabled: true,
  sound: true,
  requireInteraction: false,
  showOnlyWhenPageHidden: false,
  priority: 'all'
})

const getPermissionDescription = () => {
  switch (permission.value) {
    case 'default':
      return t('notificationSettings.permissionDefault')
    case 'granted':
      return t('notificationSettings.permissionGrantedDescription')
    case 'denied':
      return t('notificationSettings.permissionDeniedDescription')
    default:
      return ''
  }
}

const requestPermission = async () => {
  requestingPermission.value = true
  try {
    await browserNotificationService.requestPermission()
  } catch (error) {
    console.error('Failed to request notification permission:', error)
  } finally {
    requestingPermission.value = false
  }
}

const updateSettings = () => {
  browserNotificationService.updateSettings(localSettings.value)
}


const setBooleanSetting = (
  key: 'enabled' | 'sound' | 'requireInteraction' | 'showOnlyWhenPageHidden',
  value: boolean
) => {
  localSettings.value[key] = value
  updateSettings()
}

const sendTestNotification = async () => {
  sendingTest.value = true
  try {
    const success = browserNotificationService.showNotification({
      title: t('notificationSettings.testTitle'),
      body: t('notificationSettings.testBody'),
      tag: 'test-notification',
      forceShow: true
    })

    if (success) {

      errorHandler.showSuccess(t('notificationSettings.testSuccess'))
    } else {

      errorHandler.showWarning(t('notificationSettings.testFailed'))
    }
  } catch (error) {
    console.error('Failed to send test notification:', error)
    showError(error as Error)
  } finally {
    sendingTest.value = false
  }
}

onMounted(() => {
  localSettings.value = browserNotificationService.getSettings()
})
</script>

<style scoped>
.banner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--line-1);
  border-left-width: 3px;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.banner-warning {
  background-color: var(--tone-warning-bg);
  border-left-color: var(--tone-warning);
  color: var(--tone-warning-text);
}

.settings-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.setting-group {
  display: flex;
  flex-direction: column;
}

.group-title {
  margin: 0 0 var(--space-2);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--line-1);
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.setting-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) 0;
  border-bottom: 1px dashed var(--line-1);
}

.setting-item:last-child {
  border-bottom: 0;
}

.setting-info {
  flex: 1;
  min-width: 0;
}

.setting-label {
  margin: 0 0 var(--space-1);
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--ink-1);
}

.setting-description {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--ink-3);
}

.setting-control {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  min-height: 24px;
}

.priority-select {
  min-width: 180px;
}

@media (max-width: 640px) {
  .setting-item {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .setting-control {
    align-self: flex-end;
  }

  .priority-select {
    min-width: 0;
    width: 100%;
  }
}
</style>

<template>
  <teleport to="body">
    <div class="notification-container">
      <transition-group name="notification" tag="div">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          :class="[
            'notification',
            `notification-${notification.type}`,
            { 'notification-persistent': notification.persistent }
          ]"
        >
          <div class="notification-icon">
            <svg v-if="notification.type === 'success'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
            <svg v-else-if="notification.type === 'error'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
            <svg v-else-if="notification.type === 'warning'" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </div>

          <div class="notification-content">
            <div class="notification-eyebrow">
              <span class="notification-kind">{{ kindLabel(notification.type) }}</span>
              <time class="notification-time">{{ notification.createdAt }}</time>
            </div>
            <div class="notification-title">{{ notification.title }}</div>
            <div v-if="notification.message" class="notification-message">{{ notification.message }}</div>

            <div v-if="notification.actions && notification.actions.length" class="notification-actions">
              <button
                v-for="action in notification.actions"
                :key="action.label"
                type="button"
                :class="['btn btn-sm', action.primary ? 'btn-primary' : 'btn-secondary']"
                @click="action.action"
              >
                {{ action.label }}
              </button>
            </div>
          </div>

          <button
            v-if="!notification.persistent"
            type="button"
            class="notification-close"
            :title="$t('common.close')"
            :aria-label="$t('common.close')"
            @click="removeNotification(notification.id)"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { NotificationItem, NotificationType, errorHandler } from '@/utils/errorHandler'


type NotificationEntry = NotificationItem & { createdAt: string }

const { t } = useI18n()

const notifications = ref<NotificationEntry[]>([])

const kindLabel = (type: NotificationType): string => {
  switch (type) {
    case NotificationType.SUCCESS:
      return t('common.success')
    case NotificationType.ERROR:
      return t('common.error')
    case NotificationType.WARNING:
      return t('common.warning')
    default:
      return t('common.info')
  }
}

const removeNotification = (id: string) => {
  const index = notifications.value.findIndex(n => n.id === id)
  if (index !== -1) {
    notifications.value.splice(index, 1)
  }
}

const addNotification = (notification: NotificationItem) => {
  const createdAt = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  notifications.value.push({ ...notification, createdAt })


  if (!notification.persistent && notification.duration && notification.duration > 0) {
    setTimeout(() => {
      removeNotification(notification.id)
    }, notification.duration)
  }
}

onMounted(() => {

  errorHandler.registerNotificationCallback(addNotification)
})

onUnmounted(() => {

  notifications.value = []
})
</script>

<style scoped>

.notification-container {
  position: fixed;
  bottom: var(--space-6);
  right: var(--space-6);
  z-index: var(--z-toast);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 400px;
  pointer-events: none;
}


.notification {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) var(--space-4) calc(var(--space-4) + 3px);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-md);
  background-color: var(--paper-surface);
  box-shadow: var(--shadow-md);
  overflow: hidden;
  pointer-events: auto;
}

.notification::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background-color: var(--tone-info);
}

.notification-success::before {
  background-color: var(--tone-success);
}

.notification-error::before {
  background-color: var(--tone-danger);
}

.notification-warning::before {
  background-color: var(--tone-warning);
}

.notification-icon {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--tone-info);
}

.notification-success .notification-icon {
  color: var(--tone-success);
}

.notification-error .notification-icon {
  color: var(--tone-danger);
}

.notification-warning .notification-icon {
  color: var(--tone-warning);
}

.notification-content {
  flex: 1;
  min-width: 0;
}


.notification-eyebrow {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.notification-time {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
  color: var(--ink-3);
}

.notification-title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: var(--leading-snug);
  color: var(--ink-1);
}

.notification-message {
  margin-top: var(--space-1);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--ink-2);
  word-break: break-word;
}

.notification-close {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background-color: transparent;

  color: var(--ink-3);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.notification-close:hover {
  background-color: var(--paper-hover);
  color: var(--ink-1);
}

.notification-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}


.notification-enter-active,
.notification-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.notification-move {
  transition: transform 0.3s ease;
}

@media (prefers-reduced-motion: reduce) {
  .notification-enter-active,
  .notification-leave-active,
  .notification-move {
    transition: none;
  }
}


@media (max-width: 640px) {
  .notification-container {
    top: var(--space-4);
    right: var(--space-4);
    left: var(--space-4);
    bottom: auto;
    max-width: none;
  }

  .notification {
    padding: var(--space-3) var(--space-3) var(--space-3) calc(var(--space-3) + 3px);
  }

  .notification-actions {
    flex-direction: column;
  }
}
</style>

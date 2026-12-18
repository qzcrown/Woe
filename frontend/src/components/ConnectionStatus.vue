<template>

  <div
    v-if="!connected"
    class="connection-status"
    :class="connecting ? 'status-connecting' : 'status-disconnected'"
    role="status"
  >
    <span class="status-dot" aria-hidden="true"></span>

    <span class="status-label">
      {{ connecting ? $t('connection.connecting') : $t('connection.disconnected') }}
    </span>

    <button
      v-if="!connecting"
      type="button"
      class="btn btn-sm btn-primary reconnect-btn"
      :title="$t('connection.reconnect')"
      @click="emit('reconnect')"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="23 4 23 10 17 10"></polyline>
        <polyline points="1 20 1 14 7 14"></polyline>
      </svg>
      {{ $t('connection.reconnect') }}
    </button>

    <span v-if="!connecting && lastConnected" class="last-connected" :title="formatDateTime(lastConnected)">
      {{ $t('connection.lastConnected', { time: formatRelativeTime(lastConnected) }) }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { formatRelativeTime, formatDateTime } from '@/utils/datetime'

interface Props {
  connected: boolean
  connecting?: boolean
  lastConnected?: string
}

defineProps<Props>()

const emit = defineEmits<{ (e: 'reconnect'): void }>()
</script>

<style scoped>

.connection-status {
  position: fixed;
  bottom: var(--space-6);
  left: 50%;
  transform: translateX(-50%);
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
  max-width: calc(100vw - var(--space-8));
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-4);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-pill);
  background-color: var(--paper-surface);
  box-shadow: var(--shadow-md);
  transition: var(--transition-interactive);
}

.status-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  background-color: var(--tone-danger);
  transition: background-color 0.3s ease;
}

.status-connecting .status-dot {
  background-color: var(--tone-warning);
  animation: status-pulse 1.5s infinite;
}

.status-label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 500;
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-2);
  white-space: nowrap;
}

.reconnect-btn {
  flex-shrink: 0;
}

.last-connected {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--ink-3);
}

@keyframes status-pulse {
  0% {
    box-shadow: 0 0 0 0 var(--tone-warning-bg);
  }

  70% {
    box-shadow: 0 0 0 8px transparent;
  }

  100% {
    box-shadow: 0 0 0 0 transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  .status-connecting .status-dot {
    animation: none;
  }
}


@media (max-width: 768px) {
  .connection-status {
    bottom: var(--space-4);
    left: var(--space-4);
    right: var(--space-4);
    transform: none;
    max-width: none;
    justify-content: center;
  }

  .last-connected {
    width: 100%;
    text-align: center;
  }
}
</style>

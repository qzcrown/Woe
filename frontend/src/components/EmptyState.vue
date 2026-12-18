<template>
  <div class="empty-state" :class="[`empty-state-${size}`, `is-${type}`, { 'empty-state-compact': compact }]">
    <p v-if="eyebrow" class="empty-state-eyebrow">{{ eyebrow }}</p>

    <div class="empty-state-icon">
      <slot name="icon">

        <svg v-if="type === 'messages'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <svg v-else-if="type === 'applications'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
          <line x1="8" y1="21" x2="16" y2="21"></line>
          <line x1="12" y1="17" x2="12" y2="21"></line>
        </svg>
        <svg v-else-if="type === 'clients'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
        </svg>
        <svg v-else-if="type === 'users'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
        <svg v-else-if="type === 'search'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.35-4.35"></path>
        </svg>
        <svg v-else-if="type === 'error'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="16"></line>
          <line x1="8" y1="12" x2="16" y2="12"></line>
        </svg>
      </slot>
    </div>

    <div class="empty-state-content">
      <h3 class="empty-state-title">
        <slot name="title">{{ title }}</slot>
      </h3>

      <p v-if="$slots.description || description" class="empty-state-description">
        <slot name="description">{{ description }}</slot>
      </p>

      <div v-if="$slots.actions" class="empty-state-actions">
        <slot name="actions"></slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  type?: 'messages' | 'applications' | 'clients' | 'users' | 'search' | 'error' | 'default'
  title?: string
  description?: string

  eyebrow?: string
  size?: 'small' | 'medium' | 'large'
  compact?: boolean
}

withDefaults(defineProps<Props>(), {
  type: 'default',
  eyebrow: '',
  size: 'medium',
  compact: false
})
</script>

<style scoped>

.empty-state {
  --empty-tone: var(--ink-3);
  --empty-tone-bg: var(--paper-sunken);

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-8) var(--space-6);
  border: 1px dashed var(--line-2);
  border-radius: var(--radius-md);
  background-color: var(--paper-surface);
  color: var(--ink-3);
  text-align: center;
}

.empty-state.is-messages {
  --empty-tone: var(--tone-info);
  --empty-tone-bg: var(--tone-info-bg);
}

.empty-state.is-applications {
  --empty-tone: var(--accent-strong);
  --empty-tone-bg: var(--accent-soft);
}

.empty-state.is-clients {
  --empty-tone: var(--tone-success);
  --empty-tone-bg: var(--tone-success-bg);
}

.empty-state.is-users {
  --empty-tone: var(--tone-info);
  --empty-tone-bg: var(--tone-info-bg);
}

.empty-state.is-error {
  --empty-tone: var(--tone-danger);
  --empty-tone-bg: var(--tone-danger-bg);
}

.empty-state-small {
  padding: var(--space-6) var(--space-5);
}

.empty-state-large {
  padding: var(--space-10) var(--space-6);
}

.empty-state-compact {
  padding: var(--space-4);
}

.empty-state-eyebrow {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.empty-state-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: var(--radius-pill);
  background-color: var(--empty-tone-bg);
  color: var(--empty-tone);
}

.empty-state-icon svg {
  width: 26px;
  height: 26px;
}

.empty-state-small .empty-state-icon {
  width: 48px;
  height: 48px;
}

.empty-state-small .empty-state-icon svg {
  width: 22px;
  height: 22px;
}

.empty-state-large .empty-state-icon {
  width: 64px;
  height: 64px;
}

.empty-state-large .empty-state-icon svg {
  width: 30px;
  height: 30px;
}

.empty-state-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  max-width: 46ch;
}

.empty-state-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-2);
}

.empty-state-small .empty-state-title {
  font-size: var(--text-base);
}

.empty-state-large .empty-state-title {
  font-size: var(--text-xl);
}

.empty-state-description {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  color: var(--ink-3);
}

.empty-state-small .empty-state-description {
  font-size: var(--text-xs);
}

.empty-state-large .empty-state-description {
  font-size: var(--text-base);
}

.empty-state-actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  align-items: center;
  margin-top: var(--space-2);
}

.empty-state-actions :deep(button) {
  min-width: 120px;
}

.empty-state-actions :deep(a) {
  text-decoration: none;
  color: var(--color-primary);
  font-weight: 500;
  transition: var(--transition-interactive);
}

.empty-state-actions :deep(a:hover) {
  color: var(--color-primary-hover);
}


@media (max-width: 640px) {
  .empty-state {
    padding: var(--space-6) var(--space-4);
  }

  .empty-state-small {
    padding: var(--space-4);
  }

  .empty-state-large {
    padding: var(--space-8) var(--space-4);
  }

  .empty-state-actions {
    width: 100%;
  }

  .empty-state-actions :deep(button) {
    width: 100%;
  }
}
</style>

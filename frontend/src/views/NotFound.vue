<template>
  <div class="not-found-page">
    <UiCard class="not-found-slip" ticket>
      <template #header>
        <p class="not-found-code">404</p>
      </template>

      <h1 class="not-found-title">{{ $t('notFound.title') }}</h1>
      <p class="not-found-description">{{ $t('notFound.description') }}</p>

      <template #footer>
        <UiButton to="/">{{ $t('notFound.backToDashboard') }}</UiButton>
      </template>
    </UiCard>
  </div>
</template>

<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
</script>

<style scoped>

.not-found-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6) var(--space-4);
}

.not-found-slip {
  width: 100%;
  max-width: 420px;
  box-shadow: var(--shadow-lg);
}

.not-found-code {
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-4xl);
  font-weight: 600;
  line-height: var(--leading-tight);
  letter-spacing: var(--tracking-tight);
  color: var(--accent-strong);
}

.not-found-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--ink-1);
}

.not-found-description {
  margin: 0;
  max-width: 46ch;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  color: var(--ink-2);
}
</style>

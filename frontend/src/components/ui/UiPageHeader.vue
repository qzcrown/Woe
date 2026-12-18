<template>
  <header class="page-header">
    <div class="page-header-text">
      <p v-if="eyebrow || $slots.eyebrow" class="page-eyebrow">
        <slot name="eyebrow">{{ eyebrow }}</slot>
      </p>
      <h1 class="page-title">
        <slot>{{ title }}</slot>
      </h1>
      <p v-if="subtitle" class="page-subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.meta || $slots.actions" class="page-header-aside">
      <div v-if="$slots.meta" class="page-meta">
        <slot name="meta" />
      </div>
      <div v-if="$slots.actions" class="page-actions">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
interface Props {
  title?: string
  subtitle?: string
  eyebrow?: string
}

withDefaults(defineProps<Props>(), {
  title: undefined,
  subtitle: undefined,
  eyebrow: undefined
})
</script>

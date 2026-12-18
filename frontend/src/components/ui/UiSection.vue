<template>
  <section class="section">
    <header v-if="title || description || $slots.actions" class="section-header">
      <div class="section-header-text">
        <h2 class="section-title">
          <slot name="title">{{ title }}</slot>
        </h2>
        <p v-if="description" class="section-description">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="section-actions">
        <slot name="actions" />
      </div>
    </header>
    <slot />
  </section>
</template>

<script setup lang="ts">
interface Props {
  title?: string
  description?: string
}

withDefaults(defineProps<Props>(), {
  title: undefined,
  description: undefined
})
</script>

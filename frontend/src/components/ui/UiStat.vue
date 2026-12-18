<template>
  <div class="stat" :class="`stat-${tone}`">
    <div class="stat-head">
      <span class="stat-label">{{ label }}</span>
      <span v-if="$slots.icon" class="stat-icon">
        <slot name="icon" />
      </span>
    </div>
    <div class="stat-value">
      <slot>{{ value }}</slot>
    </div>
    <p v-if="hint" class="stat-hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import type { UiTone } from './types'

interface Props {
  label: string
  value?: string | number
  hint?: string
  tone?: UiTone
}

withDefaults(defineProps<Props>(), {
  value: undefined,
  hint: undefined,
  tone: 'neutral'
})
</script>

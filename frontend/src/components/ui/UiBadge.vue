<template>
  <span class="badge" :class="classes">
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { UiTone } from './types'

interface Props {
  tone?: UiTone

  mono?: boolean

  dot?: boolean
  label?: string
}

const props = withDefaults(defineProps<Props>(), {
  tone: 'neutral',
  mono: false,
  dot: false,
  label: undefined
})

const classes = computed(() => [
  `badge-${props.tone}`,
  { 'badge-mono': props.mono, 'badge-dot': props.dot }
])
</script>

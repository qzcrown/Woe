<template>
  <RouterLink
    v-if="to"
    :to="to"
    class="btn"
    :class="classes"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    @click="handleClick"
  >
    <LoadingSpinner v-if="loading" class="btn-spinner" size="small" variant="circle" />
    <slot />
  </RouterLink>
  <button
    v-else
    :type="type"
    class="btn"
    :class="classes"
    :disabled="isDisabled"
    :aria-busy="loading ? 'true' : undefined"
    @click="handleClick"
  >
    <LoadingSpinner v-if="loading" class="btn-spinner" size="small" variant="circle" />
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import type { UiButtonSize, UiButtonVariant } from './types'

interface Props {
  variant?: UiButtonVariant
  size?: UiButtonSize
  block?: boolean
  loading?: boolean
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  to?: RouteLocationRaw
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  block: false,
  loading: false,
  disabled: false,
  type: 'button',
  to: undefined
})

const emit = defineEmits<{ click: [event: MouseEvent] }>()

const isDisabled = computed(() => props.disabled || props.loading)

const classes = computed(() => [
  `btn-${props.variant}`,
  props.size === 'md' ? undefined : `btn-${props.size}`,
  { 'btn-block': props.block }
])

const handleClick = (event: MouseEvent) => {
  if (isDisabled.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

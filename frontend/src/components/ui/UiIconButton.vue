<template>
  <button
    :type="type"
    class="btn btn-icon"
    :class="classes"
    :aria-label="label"
    :title="title"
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
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import type { UiButtonSize, UiButtonVariant } from './types'

interface Props {

  label: string
  title?: string
  variant?: UiButtonVariant
  size?: UiButtonSize
  loading?: boolean
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
}

const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  variant: 'ghost',
  size: 'md',
  loading: false,
  disabled: false,
  type: 'button'
})

const emit = defineEmits<{ click: [event: MouseEvent] }>()

const isDisabled = computed(() => props.disabled || props.loading)

const classes = computed(() => [
  `btn-${props.variant}`,
  props.size === 'md' ? undefined : `btn-${props.size}`
])

const handleClick = (event: MouseEvent) => {
  if (isDisabled.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

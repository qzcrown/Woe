<template>
  <select
    :id="resolvedId"
    class="select"
    :class="[sizeClass, { 'is-invalid': isInvalid }]"
    :value="model"
    :aria-invalid="isInvalid ? 'true' : undefined"
    :aria-describedby="resolvedDescribedBy"
    @change="onChange"
  >
    <slot />
  </select>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { UI_FIELD_KEY } from './fieldContext'
import type { UiControlSize } from './types'

interface Props {
  id?: string
  invalid?: boolean
  size?: UiControlSize
}

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  invalid: false,
  size: 'md'
})

const model = defineModel<string | number>()

const field = inject(UI_FIELD_KEY, null)

const resolvedId = computed(() => props.id ?? field?.inputId)
const resolvedDescribedBy = computed(() => field?.describedBy.value)
const isInvalid = computed(() => props.invalid || Boolean(field?.invalid.value))
const sizeClass = computed(() => (props.size === 'md' ? undefined : `input-${props.size}`))

const onChange = (event: Event) => {
  model.value = (event.target as HTMLSelectElement).value
}
</script>

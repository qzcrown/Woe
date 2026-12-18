<template>
  <button
    :id="resolvedId"
    type="button"
    role="switch"
    class="switch"
    :class="{ 'is-invalid': isInvalid }"
    :aria-checked="model ? 'true' : 'false'"
    :aria-invalid="isInvalid ? 'true' : undefined"
    :aria-describedby="resolvedDescribedBy"
    :aria-label="label"
    :aria-labelledby="label ? undefined : field?.labelId"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="switch-thumb" />
  </button>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { UI_FIELD_KEY } from './fieldContext'

interface Props {
  id?: string

  label?: string
  invalid?: boolean
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  id: undefined,
  label: undefined,
  invalid: false,
  disabled: false
})

const model = defineModel<boolean>({ default: false })

const field = inject(UI_FIELD_KEY, null)

const resolvedId = computed(() => props.id ?? field?.inputId)
const resolvedDescribedBy = computed(() => field?.describedBy.value)
const isInvalid = computed(() => props.invalid || Boolean(field?.invalid.value))

const toggle = () => {
  if (props.disabled) return
  model.value = !model.value
}
</script>

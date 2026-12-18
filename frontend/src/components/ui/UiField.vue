<template>
  <div class="field">
    <label v-if="label || $slots.label" class="label" :for="inputId" :id="labelId">
      <slot name="label">{{ label }}</slot>
    </label>
    <slot :id="inputId" :described-by="describedBy" :invalid="invalid" />
    <p v-if="error" :id="errorId" class="error-text">{{ error }}</p>
    <p v-else-if="hint" :id="hintId" class="hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, provide, useId } from 'vue'
import { UI_FIELD_KEY } from './fieldContext'

interface Props {
  label?: string
  hint?: string
  error?: string
}

const props = withDefaults(defineProps<Props>(), {
  label: undefined,
  hint: undefined,
  error: undefined
})

const inputId = useId()
const labelId = `${inputId}-label`
const hintId = `${inputId}-hint`
const errorId = `${inputId}-error`

const invalid = computed(() => Boolean(props.error))
const describedBy = computed(() => (props.error ? errorId : props.hint ? hintId : undefined))

provide(UI_FIELD_KEY, { inputId, labelId, describedBy, invalid })
</script>

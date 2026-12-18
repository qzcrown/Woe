<template>
  <section class="card" :class="rootClass">
    <header v-if="hasHeader" class="card-header">
      <div v-if="title || subtitle || $slots.header" class="card-header-text">
        <slot name="header">
          <h3 v-if="title" class="card-title">{{ title }}</h3>
          <p v-if="subtitle" class="card-subtitle">{{ subtitle }}</p>
        </slot>
      </div>
      <div v-if="$slots.actions" class="card-actions">
        <slot name="actions" />
      </div>
    </header>
    <div v-if="$slots.default" class="card-body">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="card-footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import type { UiCardStripe } from './types'

interface Props {
  title?: string
  subtitle?: string

  flush?: boolean

  ticket?: boolean
  stripe?: UiCardStripe
}

const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  subtitle: undefined,
  flush: false,
  ticket: false,
  stripe: undefined
})

const slots = useSlots()

const hasHeader = computed(() =>
  Boolean(props.title || props.subtitle || slots.header || slots.actions)
)

const rootClass = computed(() => ({
  'card-ticket': props.ticket,
  'card-flush': props.flush,
  [`card-stripe-${props.stripe}`]: Boolean(props.stripe)
}))
</script>

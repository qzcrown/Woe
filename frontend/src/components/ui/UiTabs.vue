<template>
  <div ref="tablistRef" class="tabs" role="tablist">
    <button
      v-for="(item, index) in items"
      :id="`${idPrefix}-tab-${item.value}`"
      :key="item.value"
      type="button"
      role="tab"
      class="tab"
      :class="{ 'is-active': item.value === model }"
      :aria-selected="item.value === model ? 'true' : 'false'"
      :aria-controls="`${idPrefix}-panel-${item.value}`"
      :tabindex="item.value === model ? 0 : -1"
      @click="select(item.value)"
      @keydown="onKeydown($event, index)"
    >
      <span class="tab-label">{{ item.label }}</span>
      <span v-if="hasBadge(item)" class="badge badge-neutral badge-mono">{{ item.badge }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { UiTabItem } from './types'

interface Props {
  items: UiTabItem[]

  idPrefix?: string
}

const props = withDefaults(defineProps<Props>(), {
  idPrefix: 'tabs'
})

const model = defineModel<string>()

const tablistRef = ref<HTMLElement | null>(null)

const hasBadge = (item: UiTabItem) => item.badge !== undefined && item.badge !== ''

const select = (value: string) => {
  if (value === model.value) return
  model.value = value
}

const focusTab = (index: number) => {
  const buttons = tablistRef.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
  buttons?.[index]?.focus()
}

const onKeydown = (event: KeyboardEvent, index: number) => {
  const count = props.items.length
  if (count === 0) return

  let next = -1
  if (event.key === 'ArrowRight') next = (index + 1) % count
  else if (event.key === 'ArrowLeft') next = (index - 1 + count) % count
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = count - 1
  if (next === -1) return

  event.preventDefault()
  select(props.items[next].value)
  focusTab(next)
}
</script>

<template>
  <div class="modal-backdrop" :style="backdropStyle" @click="emitClose">
    <div ref="containerRef" class="modal-container" tabindex="-1" :style="containerStyle" @click.stop>
      <div class="modal-header">
        <slot name="title" />
        <button v-if="!hideClose" type="button" class="close-btn" @click="emitClose"
          :title="$t('common.close')" :aria-label="$t('common.close')">
          <X :size="16" aria-hidden="true" />
        </button>
      </div>

      <div class="modal-body" tabindex="0">
        <slot />
      </div>
      <div class="modal-footer">
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">

let modalInstanceSeq = 0
const openModalStack: number[] = []
</script>

<script setup lang="ts">
import { computed, defineEmits, onBeforeUnmount, onMounted, ref } from 'vue'
import { X } from '@lucide/vue'




const props = defineProps<{ maxWidth?: string; zIndex?: number; hideClose?: boolean }>()

const emit = defineEmits(['close'])
const emitClose = () => emit('close')

const containerStyle = computed(() =>
  props.maxWidth ? { maxWidth: props.maxWidth } : undefined
)

const backdropStyle = computed(() =>
  props.zIndex ? { zIndex: String(props.zIndex) } : undefined
)

const containerRef = ref<HTMLElement | null>(null)

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]:not([contenteditable="false"])'
].join(', ')

let instanceId = 0
let previouslyFocused: HTMLElement | null = null

const getFocusables = (): HTMLElement[] => {
  if (!containerRef.value) return []
  return Array.from(containerRef.value.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {

    if (element.matches(':disabled, input[type="hidden"]')) return false
    if (element.hasAttribute('tabindex') && element.tabIndex < 0) return false
    if (element.closest('[hidden], [inert]')) return false

    const style = getComputedStyle(element)
    if (style.visibility === 'hidden' || style.visibility === 'collapse') return false

    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      if (getComputedStyle(ancestor).display === 'none') return false
    }
    return true
  })
}

const onDocumentKeydown = (e: KeyboardEvent) => {

  if (e.key !== 'Tab' || e.defaultPrevented) return
  if (openModalStack[openModalStack.length - 1] !== instanceId) return
  const container = containerRef.value
  if (!container) return
  const focusables = getFocusables()
  if (focusables.length === 0) {
    e.preventDefault()
    container.focus()
    return
  }
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  const active = document.activeElement
  let destination: HTMLElement | undefined
  if (!container.contains(active) || active === container) {

    destination = e.shiftKey ? last : first
  } else if (e.shiftKey && active === first) {
    destination = last
  } else if (!e.shiftKey && active === last) {
    destination = first
  }

  if (destination) {
    e.preventDefault()
    destination.focus()
  }
}

onMounted(() => {
  instanceId = ++modalInstanceSeq
  openModalStack.push(instanceId)
  previouslyFocused = document.activeElement as HTMLElement | null
  document.addEventListener('keydown', onDocumentKeydown)

  const focusables = getFocusables()
  ;(focusables[0] ?? containerRef.value)?.focus()
})

onBeforeUnmount(() => {
  const idx = openModalStack.indexOf(instanceId)
  if (idx !== -1) openModalStack.splice(idx, 1)
  document.removeEventListener('keydown', onDocumentKeydown)
  previouslyFocused?.focus?.()
})
</script>

<style scoped>

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: var(--color-overlay);

  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: var(--z-modal);

  padding: var(--modal-backdrop-padding, 0);


  animation: modal-backdrop-in 180ms ease backwards;
}

.modal-container {
  width: 100%;
  max-width: 520px;

  max-height: min(90vh, calc(100vh - 2rem));

  max-height: min(90dvh, calc(100dvh - 2rem));
  background-color: var(--paper-surface);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: modal-slip-in 220ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
}



.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--modal-header-padding, var(--space-4) var(--space-5));
  border-bottom: var(--modal-header-border, 1px dashed var(--line-2));

  flex-shrink: 0;
}

.modal-body {
  flex: 1;

  min-height: 0;
  overflow-y: auto;
  padding: var(--modal-body-padding, var(--space-5));
}



.modal-body {
  scrollbar-width: thin;
  scrollbar-color: var(--line-2) transparent;
}

.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: var(--line-2);
  border-radius: var(--radius-pill);
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: var(--line-3);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  padding: var(--modal-footer-padding, var(--space-3) var(--space-5));
  border-top: var(--modal-footer-border, 1px solid var(--line-1));
  background: var(--modal-footer-bg, var(--paper-sunken));
  flex-shrink: 0;
}


.close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--ink-3);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.close-btn:hover {
  background-color: var(--paper-hover);
  color: var(--ink-1);
}

.close-btn:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 2px;
}

@keyframes modal-backdrop-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes modal-slip-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .modal-backdrop,
  .modal-container {
    animation: none;
  }
}
</style>

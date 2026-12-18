<template>
  <div
    class="user-avatar"
    :class="[`size-${size}`, { 'clickable': clickable }]"
    :tabindex="clickable ? 0 : undefined"
    :role="clickable ? 'button' : undefined"
    :aria-label="clickable ? (user.nickname || user.name) : undefined"
    @click="handleClick"
    @keydown.enter.prevent="handleClick"
    @keydown.space.prevent="handleClick"
  >
    <img
      v-if="user.avatar && !imageError"
      :src="avatarSrc"
      :alt="user.nickname || user.name"
      @error="handleImageError"
      class="avatar-image"
    />
    <div v-else class="avatar-initials">
      {{ initials }}
    </div>
    <div v-if="user.description && showTooltip" class="avatar-tooltip">
      {{ user.description }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { User } from '@/types'
import { resolveMediaUrl } from '@/utils/mediaUrl'

interface Props {
  user: User
  size?: 'small' | 'medium' | 'large'
  clickable?: boolean
  showTooltip?: boolean
}

interface Emits {
  (e: 'click'): void
}

const props = withDefaults(defineProps<Props>(), {
  size: 'medium',
  clickable: false,
  showTooltip: true
})

const emit = defineEmits<Emits>()

const imageError = ref(false)

const initials = computed(() => {
  const name = props.user.nickname || props.user.name
  return name.charAt(0).toUpperCase()
})

const avatarSrc = computed(() => resolveMediaUrl(props.user.avatar))

const handleImageError = () => {
  imageError.value = true
}

const handleClick = () => {
  if (props.clickable) {
    emit('click')
  }
}
</script>

<style scoped>

.user-avatar {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--line-2);
  border-radius: var(--radius-pill);
  background-color: var(--accent-soft);
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-weight: 600;
  line-height: 1;
  transition: var(--transition-interactive);
}

.size-small {
  width: 32px;
  height: 32px;
  font-size: var(--text-sm);
}

.size-medium {
  width: 48px;
  height: 48px;
  font-size: var(--text-xl);
}

.size-large {
  width: 80px;
  height: 80px;
  font-size: var(--text-3xl);
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-initials {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.clickable {
  cursor: pointer;
}

.clickable:hover {
  transform: scale(1.05);
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.avatar-tooltip {
  position: absolute;
  bottom: 120%;
  left: 50%;
  z-index: var(--z-dropdown);
  max-width: 200px;
  padding: var(--space-2) var(--space-3);
  overflow: hidden;
  border-radius: var(--radius-sm);
  background-color: var(--ink-1);
  color: var(--paper-surface);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  font-weight: 400;
  line-height: var(--leading-normal);
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translateX(-50%);
  transition: opacity 0.2s;
}

.user-avatar:hover .avatar-tooltip {
  opacity: 1;
}

.avatar-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  border: 6px solid transparent;
  border-top-color: var(--ink-1);
  transform: translateX(-50%);
}
</style>

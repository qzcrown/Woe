<template>
  <div class="editable-avatar" :class="[`size-${size}`, { 'has-image': hasImage }]">
    <img
      v-if="user.avatar && !imageError"
      :src="avatarSrc"
      :alt="user.nickname || user.name"
      @error="handleImageError"
      @load="handleImageLoad"
      class="avatar-image"
      :class="{ 'image-hidden': !imageLoaded || imageError }"
    />
    <div v-else class="avatar-initials">
      {{ initials }}
    </div>


    <button
      type="button"
      class="upload-overlay"
      :aria-label="t('common.upload')"
      @click="triggerUpload"
    >
      <Upload :size="20" aria-hidden="true" />
    </button>


    <button
      v-if="user.avatar && !imageError"
      type="button"
      @click="handleDelete"
      class="delete-button"
      :title="t('common.deleteAvatar')"
      :aria-label="t('common.deleteAvatar')"
    >
      <X :size="12" aria-hidden="true" />
    </button>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      @change="handleFileChange"
      class="file-input"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Upload, X } from '@lucide/vue'
import type { User } from '@/types'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { useAlert } from '@/composables/useAlert'
import { resolveMediaUrl } from '@/utils/mediaUrl'

const { t } = useI18n()
const { warning } = useAlert()

interface Props {
  user: User
  size?: 'small' | 'medium' | 'large'
}

interface Emits {
  (e: 'upload', file: File): void
  (e: 'delete'): void
}

const props = withDefaults(defineProps<Props>(), {
  size: 'medium'
})

const emit = defineEmits<Emits>()
const { confirm: confirmDialog } = useConfirmDialog()

const fileInput = ref<HTMLInputElement>()
const imageError = ref(false)
const imageLoaded = ref(false)


watch(() => props.user, () => {
  imageError.value = false
  imageLoaded.value = false
})

const initials = computed(() => {
  const name = props.user.nickname || props.user.name
  return name.charAt(0).toUpperCase()
})

const hasImage = computed(() => {
  return props.user.avatar && !imageError.value && imageLoaded.value
})

const avatarSrc = computed(() => resolveMediaUrl(props.user.avatar))

const triggerUpload = () => {
  fileInput.value?.click()
}

const handleFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (file) {

    if (!file.type.startsWith('image/')) {
      await warning(t('common.selectImageFile'))
      return
    }


    if (file.size > 1 * 1024 * 1024) {
      await warning(t('common.imageSizeLimit'))
      return
    }

    emit('upload', file)
  }


  target.value = ''
}

const handleImageError = () => {
  imageError.value = true
}

const handleImageLoad = () => {
  imageLoaded.value = true
}

const handleDelete = async () => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('users.avatarDeleteConfirm'),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'warning'
  })

  if (confirmed) {
    emit('delete')
  }
}
</script>

<style scoped>

.editable-avatar {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--line-1);
  border-radius: var(--radius-pill);
  background-color: var(--accent-soft);
  color: var(--accent-strong);
  font-family: var(--font-display);
  font-weight: 600;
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
  width: 96px;
  height: 96px;
  font-size: var(--text-3xl);
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: opacity 0.2s;
}

.avatar-image.image-hidden {
  opacity: 0;
  position: absolute;
  pointer-events: none;
}

.avatar-initials {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.has-image {
  background-color: var(--paper-surface);
}


.upload-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background-color: var(--color-overlay);

  color: var(--on-overlay);
  opacity: 0;
  cursor: pointer;
  transition: opacity 0.2s;
}

.editable-avatar:hover .upload-overlay,
.upload-overlay:focus-visible {
  opacity: 1;
}


@media (hover: none) {
  .upload-overlay {
    opacity: 0.85;
  }

  .delete-button {
    opacity: 1;
  }
}


.delete-button {
  position: absolute;
  top: var(--space-1);
  right: var(--space-1);
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid var(--paper-surface);
  border-radius: var(--radius-pill);
  background-color: var(--tone-danger);
  color: var(--color-text-inverse);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s, background-color 0.2s;
}

.editable-avatar:hover .delete-button,
.delete-button:focus-visible {
  opacity: 1;
}

.delete-button:hover {
  background-color: var(--color-error-hover);
}

.file-input {
  display: none;
}
</style>

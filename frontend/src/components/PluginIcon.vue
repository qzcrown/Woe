<template>
  <div class="plugin-icon" :class="[`size-${size}`, { 'has-image': hasImage }]">
    <img
      v-if="imageSrc"
      :src="imageSrc"
      :alt="name"
      @error="handleImageError"
      @load="handleImageLoad"
      class="icon-image"
      :class="{ 'image-hidden': !imageLoaded || imageError }"
    />
    <div v-if="!hasImage" class="icon-placeholder">
      <Package :size="glyphSize" aria-hidden="true" />
    </div>

    <button
      v-if="showUploadOverlay"
      type="button"
      class="upload-overlay"
      :aria-label="uploading ? $t('common.uploading') : $t('common.changeIcon')"
      @click="triggerFileInput"
    >
      <div class="upload-content">
        <Upload :size="18" aria-hidden="true" />
        <span aria-hidden="true">{{ uploading ? $t('common.uploading') : $t('common.changeIcon') }}</span>
      </div>
    </button>

    <button
      v-if="showDeleteButton && hasImage"
      type="button"
      @click="deleteImage"
      class="delete-button"
      :title="$t('common.deleteIcon')"
      :aria-label="$t('common.deleteIcon')"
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
import { Package, Upload, X } from '@lucide/vue'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { useAlert } from '@/composables/useAlert'
import { resolveMediaUrl } from '@/utils/mediaUrl'

interface Props {
  name: string
  icon?: string
  size?: 'small' | 'medium' | 'large'
  showUploadOverlay?: boolean
  showDeleteButton?: boolean
  uploading?: boolean
}

interface Emits {
  (e: 'upload', file: File): void
  (e: 'delete'): void
}

const { t } = useI18n()
const { confirm: confirmDialog } = useConfirmDialog()
const { warning } = useAlert()

const props = withDefaults(defineProps<Props>(), {
  size: 'medium',
  showUploadOverlay: false,
  showDeleteButton: false,
  uploading: false
})

const emit = defineEmits<Emits>()

const fileInput = ref<HTMLInputElement>()
const imageError = ref(false)
const imageLoaded = ref(false)


watch(() => props.icon, () => {
  imageError.value = false
  imageLoaded.value = false
})

const hasImage = computed(() => {
  return props.icon && !imageError.value && imageLoaded.value
})

const imageSrc = computed(() => resolveMediaUrl(props.icon))


const glyphSize = computed(() => {
  if (props.size === 'small') return 18
  if (props.size === 'large') return 32
  return 24
})

const triggerFileInput = () => {
  if (props.uploading) return
  fileInput.value?.click()
}

const handleFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (file) {

    if (!file.type.startsWith('image/')) {
      await warning(t('plugins.invalidFileType'))
      return
    }


    if (file.size > 1 * 1024 * 1024) {
      await warning(t('plugins.fileTooLarge'))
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

const deleteImage = async () => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('plugins.deleteIconConfirm'),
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

.plugin-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--line-1);
  border-radius: var(--radius-md);
  background-color: var(--paper-sunken);
  color: var(--ink-3);
  transition: var(--transition-interactive);
}

.size-small {
  width: 40px;
  height: 40px;
}

.size-medium {
  width: 64px;
  height: 64px;
}

.size-large {
  width: 96px;
  height: 96px;
}

.icon-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: opacity 0.2s;
}

.icon-image.image-hidden {
  opacity: 0;
  position: absolute;
  pointer-events: none;
}

.icon-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--ink-3);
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

.plugin-icon:hover .upload-overlay,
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

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  font-family: var(--font-display);
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--color-text-inverse);
}

.delete-button {
  position: absolute;
  top: var(--space-1);
  right: var(--space-1);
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

.plugin-icon:hover .delete-button,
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

<template>
  <div class="application-icon" :class="[`size-${size}`, { 'has-image': hasImage }]">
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
      <AppWindow :size="glyphSize" aria-hidden="true" />
    </div>

    <button
      v-if="showUploadOverlay"
      type="button"
      class="upload-overlay"
      :aria-label="t('common.upload')"
      @click="triggerFileInput"
    >
      <div class="upload-content">
        <Upload :size="18" aria-hidden="true" />
        <span aria-hidden="true">{{ t('common.upload') }}</span>
      </div>
    </button>

    <button
      v-if="showDeleteButton && hasImage && hasCustomImage"
      type="button"
      @click="deleteImage"
      class="delete-button"
      :title="t('common.deleteIcon')"
      :aria-label="t('common.deleteIcon')"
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
import { AppWindow, Upload, X } from '@lucide/vue'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { useAlert } from '@/composables/useAlert'
import { resolveMediaUrl, hasCustomApplicationImage } from '@/utils/mediaUrl'

const { t } = useI18n()
const { warning } = useAlert()

interface Props {
  name: string
  image?: string
  size?: 'small' | 'medium' | 'large'
  showUploadOverlay?: boolean
  showDeleteButton?: boolean
  appId?: number
}

interface Emits {
  (e: 'upload', file: File): void
  (e: 'delete'): void
}

const props = withDefaults(defineProps<Props>(), {
  size: 'medium',
  showUploadOverlay: false,
  showDeleteButton: false
})

const emit = defineEmits<Emits>()
const { confirm: confirmDialog } = useConfirmDialog()

const fileInput = ref<HTMLInputElement>()
const imageError = ref(false)
const imageLoaded = ref(false)


watch(() => props.image, () => {
  imageError.value = false
  imageLoaded.value = false
})

const hasImage = computed(() => {
  return props.image && !imageError.value && imageLoaded.value
})



const hasCustomImage = computed(() => hasCustomApplicationImage(props.image))

const imageSrc = computed(() => resolveMediaUrl(props.image))


const glyphSize = computed(() => {
  if (props.size === 'small') return 18
  if (props.size === 'large') return 32
  return 24
})

const triggerFileInput = () => {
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

const deleteImage = async () => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('applications.deleteIconConfirm'),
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

.application-icon {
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
  opacity: 0;
  cursor: pointer;
  transition: opacity 0.2s;
}

.application-icon:hover .upload-overlay,
.upload-overlay:focus-visible {
  opacity: 1;
}


@media (hover: none) {
  .upload-overlay {
    opacity: 0.85;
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

  color: var(--on-overlay);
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

.application-icon:hover .delete-button,
.delete-button:focus-visible {
  opacity: 1;
}

@media (hover: none) {
  .delete-button {
    opacity: 1;
  }
}

.delete-button:hover {
  background-color: var(--color-error-hover);
}

.file-input {
  display: none;
}
</style>

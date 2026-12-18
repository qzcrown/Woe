<template>
  <BaseModal v-if="show && active" max-width="560px" @close="close">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ $t('plugins.editEyebrow') }}</p>
        <h2 class="modal-title">{{ $t('plugins.editPlugin') }}</h2>
      </div>
    </template>

    <div class="form">

      <div class="field">
        <span class="label">{{ $t('plugins.icon') }}</span>
        <div class="icon-row">
          <PluginIcon
            :name="plugin.name"
            :icon="localIcon"
            size="large"
            :show-upload-overlay="true"
            :show-delete-button="true"
            :uploading="uploadingIcon"
            @upload="handleIconUpload"
            @delete="handleIconDelete"
          />
          <p class="hint">{{ $t('plugins.iconHint') }}</p>
        </div>
      </div>

      <UiField :label="$t('plugins.name')" :error="nameError">
        <UiInput v-model="editedName" type="text" />
      </UiField>

      <UiField :label="$t('plugins.configuration')" :hint="$t('plugins.configHint')">
        <UiTextarea
          v-model="editedConfig"
          class="config-textarea"
          :placeholder="configExample || $t('plugins.configPlaceholder')"
          spellcheck="false"
        />
      </UiField>
    </div>

    <template #footer>
      <UiButton variant="secondary" @click="close">{{ $t('common.cancel') }}</UiButton>
      <UiButton class="save-btn" variant="accent" :loading="saving" :disabled="!editedName" @click="save">
        {{ $t('common.save') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import PluginIcon from './PluginIcon.vue'
import BaseModal from './BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import { pluginApi } from '@/services/api'
import { createPluginUiHost, type PluginUiHost } from '@/plugins/host'
import type { Plugin } from '@/types'

const props = defineProps<{
  show: boolean
  plugin: Plugin
}>()

const emit = defineEmits<{
  close: []
  updated: []
}>()

const { t } = useI18n()

const editedName = ref('')
const editedConfig = ref('')
const configExample = ref('')
const saving = ref(false)
const uploadingIcon = ref(false)
const localIcon = ref<string | undefined>()

const nameError = ref('')


watch(() => props.plugin?.icon, (newIcon) => {
  localIcon.value = newIcon
}, { immediate: true })

const active = ref(false)
let host: PluginUiHost | undefined
const reset = () => { active.value = false; editedName.value = ''; editedConfig.value = ''; saving.value = false; uploadingIcon.value = false; nameError.value = '' }
watch(() => [props.show, props.plugin.id] as const, async ([open, id]) => {
  host?.dispose(); reset()
  if (!open) return
  const current = host = createPluginUiHost({ ownerId: 0 })
  active.value = true
  current.signal.addEventListener('abort', reset, { once: true })
  editedName.value = props.plugin.name
  configExample.value = props.plugin.configExample || ''
  try {
    const res = await pluginApi.getConfig(id, current.requestOptions)
    if (current.isCurrent()) editedConfig.value = res.data || ''
  } catch (err) { current.notify.error(err, t('plugins.loadError')) }
}, { immediate: true, flush: 'sync' })
onUnmounted(() => host?.dispose())
const close = () => { host?.dispose(); reset(); emit('close') }
const handleIconUpload = async (file: File) => {
  const current = host; const id = props.plugin.id
  if (!current?.isCurrent()) return
  uploadingIcon.value = true
  try {
    const res = await pluginApi.uploadImage(id, file, current.requestOptions)
    if (!current.isCurrent()) return
    localIcon.value = res.data.icon; current.notify.success(t('plugins.iconUploaded')); emit('updated')
  } catch (err) { current.notify.error(err, t('plugins.iconUploadError')) }
  finally { if (current.isCurrent()) uploadingIcon.value = false }
}
const handleIconDelete = async () => {
  const current = host; const id = props.plugin.id
  if (!current?.isCurrent()) return
  try {
    await pluginApi.deleteImage(id, current.requestOptions)
    if (!current.isCurrent()) return
    localIcon.value = undefined; current.notify.success(t('plugins.iconDeleted')); emit('updated')
  } catch (err) { current.notify.error(err, t('plugins.iconDeleteError')) }
}
const save = async () => {
  const current = host; const id = props.plugin.id
  if (!current?.isCurrent() || saving.value) return

  const name = editedName.value.trim()
  if (!name) { nameError.value = t('plugins.nameRequired'); return }
  nameError.value = ''
  const yaml = editedConfig.value
  saving.value = true
  try {
    if (name !== props.plugin.name) await pluginApi.updateName(id, name, current.requestOptions)
    if (!current.isCurrent()) return
    await pluginApi.updateConfig(id, yaml, current.requestOptions)
    if (!current.isCurrent()) return
    current.notify.success(t('plugins.updateSucceeded')); emit('updated'); close()
  } catch (err) { current.notify.error(err, t('plugins.updateError')) }
  finally { if (current.isCurrent()) saving.value = false }
}
</script>

<style scoped>
.slip-heading {
  min-width: 0;
}

.modal-title {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  line-height: var(--leading-snug);
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.icon-row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.icon-row .hint {
  margin: 0;
}


.config-textarea {
  min-height: 200px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}
</style>

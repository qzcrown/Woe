<template>
  <BaseModal v-if="show && active" max-width="500px" @close="close">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ $t('plugins.createEyebrow') }}</p>
        <h2 class="modal-title">{{ $t('plugins.addPlugin') }}</h2>
      </div>
    </template>

    <div class="form">
      <UiField :label="$t('plugins.type')" :hint="loadingTypes ? $t('common.loading') : undefined">
        <UiSelect v-model="selectedType" :disabled="loadingTypes">
          <option v-for="type in availableTypes" :key="type.value" :value="type.value">
            {{ type.label }}
          </option>
        </UiSelect>
      </UiField>
      <p v-if="!loadingTypes && availableTypes.length === 0" class="error-text" role="alert">
        {{ $t('plugins.noAvailableTypes') }}
      </p>

      <UiField :label="$t('plugins.name')" :error="nameError">
        <UiInput
          v-model="name"
          type="text"
          :placeholder="$t('plugins.namePlaceholder')"
          @keyup.enter="submit"
        />
      </UiField>
    </div>

    <template #footer>
      <UiButton variant="secondary" @click="close">{{ $t('common.cancel') }}</UiButton>
      <UiButton
        class="submit-btn"
        variant="accent"
        :loading="creating"
        :disabled="!name || !selectedType"
        @click="submit"
      >
        {{ $t('common.create') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import { pluginApi } from '@/services/api'
import { createPluginUiHost, type PluginUiHost } from '@/plugins/host'

const props = defineProps<{
  show: boolean
  targetUserId?: number
}>()

const emit = defineEmits<{
  close: []
  created: []
}>()

const { t } = useI18n()


const availableTypes = ref<{ value: string; label: string }[]>([])
const loadingTypes = ref(false)
const selectedType = ref('')
const name = ref('')
const creating = ref(false)

const nameError = ref('')

const active = ref(false)
let host: PluginUiHost | undefined
const reset = () => { active.value = false; name.value = ''; selectedType.value = ''; availableTypes.value = []; creating.value = false; loadingTypes.value = false; nameError.value = '' }
watch(() => [props.show, props.targetUserId] as const, async ([open, owner]) => {
  host?.dispose(); reset()
  if (!open) return
  const current = host = createPluginUiHost({ ownerId: owner ?? 0 })
  active.value = true; loadingTypes.value = true
  current.signal.addEventListener('abort', reset, { once: true })
  try {
    const res = await pluginApi.getAvailablePlugins(current.requestOptions)
    if (!current.isCurrent()) return
    availableTypes.value = res.data.map(p => ({ value: p.modulePath, label: p.name }))
    selectedType.value = availableTypes.value[0]?.value ?? ''
  } catch (err) { current.notify.error(err, t('plugins.loadError')) }
  finally { if (current.isCurrent()) loadingTypes.value = false }
}, { immediate: true, flush: 'sync' })
onUnmounted(() => host?.dispose())
const close = () => { host?.dispose(); reset(); emit('close') }
const submit = async () => {
  const current = host; const owner = props.targetUserId
  if (!current?.isCurrent() || creating.value) return

  const trimmedName = name.value.trim()
  if (!trimmedName) { nameError.value = t('plugins.nameRequired'); return }
  if (!selectedType.value) return
  nameError.value = ''
  creating.value = true
  try {
    await pluginApi.createPlugin(selectedType.value, trimmedName, owner, current.requestOptions)
    if (!current.isCurrent()) return
    current.notify.success(t('plugins.createSuccess')); emit('created'); close()
  } catch (err) { current.notify.error(err, t('plugins.createError')) }
  finally { if (current.isCurrent()) creating.value = false }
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
</style>

<template>
  <div class="config-editor">
    <textarea
      v-model="configText"
      class="textarea config-textarea"
      :placeholder="plugin.configExample || t('plugins.configPlaceholder')"
      spellcheck="false"
    ></textarea>
    <div class="config-actions">
      <UiButton class="save-btn" variant="accent" :loading="saving" @click="emit('save', configText)">
        {{ t('common.save') }}
      </UiButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import UiButton from '@/components/ui/UiButton.vue'
import type { ConfigEditorEmits, ConfigEditorProps } from './types'






const props = defineProps<ConfigEditorProps>()
const emit = defineEmits<ConfigEditorEmits>()

const { t } = useI18n()

const configText = ref(props.configYaml)
</script>

<style scoped>

.config-editor {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.config-textarea {
  min-height: 300px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.config-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}
</style>

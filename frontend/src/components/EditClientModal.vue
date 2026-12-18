<template>
  <BaseModal @close="onClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ t('clients.editEyebrow') }}</p>
        <h2 class="modal-title">{{ t('clients.editTitle') }}</h2>
      </div>
    </template>

    <form class="form" @submit.prevent="onSubmit">
      <UiField :label="t('clients.name')" :error="nameError">
        <UiInput v-model="name" type="text" required :placeholder="client.name" />
      </UiField>


      <p v-if="client.elevatedUntil" class="elevated-row">
        <span class="elevated-label">{{ t('clients.elevatedUntil') }}</span>
        <UiBadge tone="accent" mono dot>{{ elevatedUntilText }}</UiBadge>
      </p>

      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>

    <template #footer>
      <UiButton variant="secondary" :disabled="submitting" @click="onClose">
        {{ t('common.cancel') }}
      </UiButton>
      <UiButton class="primary" variant="accent" :disabled="submitting || !name" @click="onSubmit">
        {{ submitting ? t('clients.updating') : t('clients.update') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import { clientApi } from '@/services/api'
import { formatDateTime } from '@/utils/datetime'

const { t } = useI18n()

const props = defineProps<{
  client: any
}>()

const emit = defineEmits<{ (e: 'close'): void; (e: 'updated'): void }>()

const name = ref<string>(props.client.name)
const submitting = ref(false)
const error = ref('')

const nameError = ref('')

const elevatedUntilText = computed(() => formatDateTime(props.client.elevatedUntil))

const onClose = () => emit('close')

const onSubmit = async () => {
  error.value = ''
  nameError.value = ''
  const trimmedName = name.value.trim()
  if (!trimmedName) {
    nameError.value = t('clients.nameRequired')
    return
  }
  submitting.value = true
  try {
    await clientApi.updateClient(props.client.id, {
      name: trimmedName,
    })
    emit('updated')
    emit('close')
  } catch (e: any) {
    error.value = e?.errorDescription || t('clients.updateError')
  } finally {
    submitting.value = false
  }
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

.elevated-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  background-color: var(--paper-sunken);
}

.elevated-label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}
</style>

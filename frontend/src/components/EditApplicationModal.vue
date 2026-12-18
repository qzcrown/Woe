<template>
  <BaseModal @close="onClose">
    <template #title>
      <div class="slip-heading">
        <p class="ds-eyebrow">{{ t('editApplication.eyebrow') }}</p>
        <h2 class="modal-title">{{ t('editApplication.title') }}</h2>
      </div>
    </template>

    <form class="form" @submit.prevent="onSubmit">
      <UiField :label="t('editApplication.name')" :error="nameError">
        <UiInput v-model="name" type="text" required :placeholder="application.name" />
      </UiField>

      <UiField :label="t('editApplication.description')">
        <UiTextarea
          v-model="description"
          :placeholder="application.description || t('editApplication.descriptionPlaceholder')"
        />
      </UiField>

      <UiField :label="t('editApplication.defaultPriority')" :hint="t('createApplication.priorityPlaceholder')">
        <UiInput v-model="defaultPriority" type="number" min="0" max="3" />
      </UiField>

      <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    </form>

    <template #footer>
      <UiButton variant="secondary" :disabled="submitting" @click="onClose">
        {{ t('editApplication.cancel') }}
      </UiButton>
      <UiButton variant="accent" :disabled="submitting || !name" @click="onSubmit">
        {{ submitting ? t('editApplication.updating') : t('editApplication.update') }}
      </UiButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseModal from './BaseModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import { applicationApi } from '@/services/api'




const { t } = useI18n()

const props = defineProps<{
  application: any
}>()

const emit = defineEmits<{ (e: 'close'): void; (e: 'updated'): void }>()

const name = ref<string>(props.application.name)
const description = ref<string>(props.application.description || '')
const defaultPriority = ref<string | number>(props.application.defaultPriority ?? '')
const submitting = ref(false)
const error = ref('')

const nameError = ref('')

const onClose = () => emit('close')


const parsePriority = (raw: string | number): number | undefined => {
  if (raw === '') return undefined
  const parsed = Number(raw)
  return Number.isFinite(parsed) ? parsed : undefined
}

const onSubmit = async () => {
  error.value = ''
  nameError.value = ''
  const trimmedName = name.value.trim()
  if (!trimmedName) {
    nameError.value = t('editApplication.nameRequired')
    return
  }
  submitting.value = true
  try {
    await applicationApi.updateApplication(props.application.id, {
      name: trimmedName,
      description: description.value.trim() || undefined,
      defaultPriority: parsePriority(defaultPriority.value),
    })
    emit('updated')
    emit('close')
  } catch (e: any) {
    error.value = e?.errorDescription || t('editApplication.updateError')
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
</style>

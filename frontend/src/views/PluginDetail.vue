<template>
  <Layout>
    <div class="plugin-detail">
      <div v-if="loading" class="loading-container">
        <LoadingSpinner :text="$t('pluginDetail.loadingDetails')" />
      </div>

      <div v-else-if="error" class="error-container">
        <div class="card card-stripe-danger error-message">
          <h3 class="card-title">{{ $t('pluginDetail.errorTitle') }}</h3>
          <p class="card-subtitle">{{ error }}</p>
          <UiButton class="retry-btn" variant="secondary" @click="loadPlugin">
            {{ $t('pluginDetail.retry') }}
          </UiButton>
        </div>
      </div>

      <div v-else-if="plugin" class="plugin-content">
        <UiPageHeader :eyebrow="$t('pluginDetail.eyebrow')">
          <template #default>
            <span v-if="!editingName" class="plugin-name">{{ plugin.name }}</span>
            <input
              v-else
              ref="nameInput"
              v-model="editedName"
              type="text"
              class="input name-input"
              @keyup.enter="saveName"
              @keyup.esc="cancelEditName"
            />
          </template>
          <template #actions>
            <UiButton
              v-if="!editingName"
              class="edit-name-btn"
              variant="secondary"
              size="sm"
              :title="$t('pluginDetail.rename')"
              @click="startEditingName"
            >
              <Pencil :size="14" aria-hidden="true" />
              <span>{{ $t('pluginDetail.rename') }}</span>
            </UiButton>
            <template v-else>
              <UiButton
                class="save-btn"
                variant="accent"
                size="sm"
                :loading="savingName"
                :disabled="!editedName"
                @click="saveName"
              >
                {{ $t('common.save') }}
              </UiButton>
              <UiButton class="cancel-btn" variant="secondary" size="sm" @click="cancelEditName">
                {{ $t('common.cancel') }}
              </UiButton>
            </template>
            <UiButton
              class="toggle-btn"
              :variant="plugin.enabled ? 'secondary' : 'accent'"
              :loading="togglingPlugin"
              :disabled="!plugin.enabled && isUnavailable"
              :title="!plugin.enabled && isUnavailable ? $t('plugins.unavailable') : undefined"
              @click="togglePlugin"
            >
              {{ plugin.enabled ? $t('common.disable') : $t('common.enable') }}
            </UiButton>
          </template>
        </UiPageHeader>

        <div class="back-row">
          <RouterLink to="/plugins" class="back-link">
            <ArrowLeft :size="12" aria-hidden="true" />
            <span>{{ $t('pluginDetail.backToPlugins') }}</span>
          </RouterLink>
        </div>


        <UiCard
          :title="$t('pluginDetail.basicTitle')"
          :subtitle="$t('pluginDetail.basicDescription')"
          stripe="accent"
          ticket
        >
          <div class="dossier">
            <div class="plugin-icon-large">
              <PluginIcon
                :name="plugin.name"
                :icon="plugin.icon"
                size="large"
                :show-upload-overlay="true"
                :show-delete-button="true"
                :uploading="uploadingIcon"
                @upload="uploadIcon"
                @delete="deleteIcon"
              />
            </div>

            <div class="dossier-text">
              <div class="status-row">
                <UiBadge :tone="plugin.enabled ? 'success' : 'neutral'" dot>
                  {{ plugin.enabled ? $t('common.enabled') : $t('common.disabled') }}
                </UiBadge>

                <UiBadge v-if="isUnavailable" tone="danger">
                  {{ $t('plugins.unavailable') }}
                </UiBadge>
              </div>

              <dl class="meta-list">
                <div class="meta-item">
                  <dt>{{ $t('pluginDetail.metaId') }}</dt>
                  <dd>{{ plugin.id }}</dd>
                </div>
                <div class="meta-item">
                  <dt>{{ $t('pluginDetail.modulePath') }}</dt>
                  <dd>{{ plugin.modulePath }}</dd>
                </div>
                <div class="meta-item">
                  <dt>{{ $t('plugins.author') }}</dt>
                  <dd>{{ plugin.author || $t('common.unknown') }}</dd>
                </div>
                <div class="meta-item">
                  <dt>{{ $t('plugins.license') }}</dt>
                  <dd>{{ plugin.license || $t('common.unknown') }}</dd>
                </div>
              </dl>

              <a
                v-if="plugin.website"
                :href="plugin.website"
                target="_blank"
                rel="noreferrer"
                class="plugin-website"
              >
                <span>{{ plugin.website }}</span>
                <ExternalLink :size="12" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div v-if="plugin.capabilities && plugin.capabilities.length" class="capabilities-list">
            <span
              v-for="capability in plugin.capabilities"
              :key="capability"
              class="badge badge-neutral badge-mono"
            >
              {{ capability }}
            </span>
          </div>
        </UiCard>


        <UiCard
          :title="$t('pluginDetail.configuration')"
          :subtitle="$t('pluginDetail.configDescription')"
          :stripe="isUnavailable ? 'danger' : 'info'"
          ticket
        >
          <template #actions>
            <UiButton
              v-if="!isUnavailable"
              :class="['config-mode-btn', editMode ? 'cancel-btn' : 'edit-btn']"
              variant="secondary"
              size="sm"
              @click="editMode ? cancelEdit() : startEdit()"
            >
              {{ editMode ? $t('common.cancel') : $t('common.edit') }}
            </UiButton>
          </template>


          <p v-if="isUnavailable" class="config-unavailable-hint">
            {{ $t('pluginDetail.unavailableHint') }}
          </p>

          <div v-if="!editMode && config" class="config-display">
            <pre class="config-content">{{ config }}</pre>
          </div>



          <component
            v-else-if="editMode"
            :is="configEditorComponent"
            :config-yaml="config"
            :plugin="plugin"
            :host="uiHost"
            :saving="savingConfig"
            @save="onEditorSave"
            @cancel="cancelEdit"
          />


          <p v-if="editMode && configSaveError" class="config-save-error">{{ configSaveError }}</p>

          <div v-if="!editMode && !config" class="no-config">
            <p>{{ $t('pluginDetail.noConfig') }}</p>
          </div>
        </UiCard>


        <UiCard
          v-if="hasDisplay"
          :title="$t('pluginDetail.pluginDisplay')"
          stripe="neutral"
          ticket
        >
          <template #actions>
            <UiButton class="refresh-btn" variant="secondary" size="sm" :loading="loadingDisplay" @click="refreshDisplay">
              {{ $t('common.refresh') }}
            </UiButton>
          </template>

          <div v-if="loadingDisplay" class="loading-container">
            <LoadingSpinner :text="$t('pluginDetail.loadingDisplay')" />
          </div>

          <div v-else-if="displayContent" class="display-content">
            <div v-html="displayContent"></div>
          </div>

          <div v-else class="no-display">
            <p>{{ $t('pluginDetail.noDisplay') }}</p>
          </div>
        </UiCard>


        <UiCard
          :title="$t('pluginDetail.executionLogs')"
          :subtitle="$t('pluginDetail.logsDescription')"
          stripe="neutral"
          ticket
        >
          <template #actions>
            <UiButton class="refresh-btn" variant="secondary" size="sm" :loading="loadingLogs" @click="loadLogs">
              {{ $t('common.refresh') }}
            </UiButton>
          </template>

          <div v-if="loadingLogs" class="loading-container">
            <LoadingSpinner :text="$t('pluginDetail.loadingLogs')" />
          </div>
          <p v-else-if="logs.length === 0" class="no-display">{{ $t('pluginDetail.noLogs') }}</p>
          <div v-else class="logs-table-wrap">
            <table class="table table-compact logs-table">
              <thead>
                <tr>
                  <th>{{ $t('pluginDetail.logTime') }}</th>
                  <th>{{ $t('pluginDetail.logEvent') }}</th>
                  <th>{{ $t('pluginDetail.logStatus') }}</th>
                  <th>{{ $t('pluginDetail.logDuration') }}</th>
                  <th>{{ $t('pluginDetail.logError') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in logs" :key="item.id">
                  <td class="log-time">{{ item.createdAt }}</td>
                  <td class="log-event">{{ item.event }}</td>
                  <td>
                    <UiBadge
                      :tone="item.status == 1 || item.status == 'ok' ? 'success' : 'danger'"
                      dot
                    >
                      {{ item.status == 1 || item.status == 'ok' ? $t('common.success') : $t('pluginDetail.failure') }}
                    </UiBadge>
                  </td>
                  <td class="log-duration">{{ item.durationMs }} ms</td>
                  <td class="log-error">{{ item.error || $t('common.none') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </UiCard>


        <UiSection v-if="isAdmin" :title="$t('pluginDetail.dangerTitle')" :description="$t('pluginDetail.dangerDescription')">
          <div class="card card-stripe-danger danger-card">
            <div class="danger-text">
              <h3 class="card-title">{{ $t('pluginDetail.deleteInstance') }}</h3>
              <p class="card-subtitle">{{ $t('plugins.deleteConfirm', { name: plugin.name }) }}</p>
            </div>
            <UiButton class="delete-btn" variant="danger" :loading="deleting" :disabled="deleting" @click="confirmDelete">
              <Trash2 :size="14" aria-hidden="true" />
              <span>{{ $t('common.delete') }}</span>
            </UiButton>
          </div>
        </UiSection>
      </div>
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, watch, onUnmounted, nextTick, type Component } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ExternalLink, Pencil, Trash2 } from '@lucide/vue'
import Layout from '@/components/Layout.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import PluginIcon from '@/components/PluginIcon.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import UiSection from '@/components/ui/UiSection.vue'
import { pluginApi } from '@/services/api'
import PluginConfigEditor from '@/plugins/PluginConfigEditor.vue'
import { getPluginConfigEditor } from '@/plugins/catalog'
import { createPluginUiHost } from '@/plugins/host'
import type { PluginUiHost } from '@/plugins/types'
import { useAuthStore } from '@/stores/auth'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { ApiError, type Plugin } from '@/types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { confirm: confirmDialog } = useConfirmDialog()

const plugin = ref<Plugin | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const togglingPlugin = ref(false)
const config = ref<string>('')
const editMode = ref(false)
const savingConfig = ref(false)
const configSaveError = ref<string | null>(null)
const displayContent = ref<string>('')
const loadingDisplay = ref(false)
const logs = ref<any[]>([])

const uiHost = shallowRef<PluginUiHost>(createPluginUiHost({ ownerId: authStore.user?.id ?? 0 }))
onUnmounted(() => uiHost.value.dispose())

const editingName = ref(false)
const editedName = ref('')
const savingName = ref(false)
const nameInput = ref<HTMLInputElement>()


const uploadingIcon = ref(false)
const loadingLogs = ref(false)


const deleting = ref(false)

const isAdmin = computed(() => authStore.user?.admin === true)

const pluginId = computed(() => {
  return Number(route.params.id)
})

const hasDisplay = computed(() => {
  return plugin.value?.capabilities?.includes('displayer')
})


const isUnavailable = computed(() => plugin.value?.availability === 'unavailable')


const configEditorComponent = computed<Component>(() => {
  if (!plugin.value) return PluginConfigEditor
  return getPluginConfigEditor(plugin.value.modulePath) ?? PluginConfigEditor
})


const hasPackageConfigEditor = computed(() =>
  plugin.value !== null && getPluginConfigEditor(plugin.value.modulePath) !== null
)

const loadPlugin = async () => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  loading.value = true
  error.value = null

  try {
    const response = await pluginApi.getPlugins(current.requestOptions)
    if (!current.isCurrent()) return
    const plugins = response.data || []
    plugin.value = plugins.find(p => p.id === id) || null

    if (plugin.value) {

      try {
        const configResponse = await pluginApi.getConfig(id, current.requestOptions)
        if (!current.isCurrent()) return
        config.value = configResponse.data
      } catch (err) {
        if (!current.isCurrent()) return

        console.warn('Failed to load plugin configuration:', err)
      }

      if (!current.isCurrent()) return
      void loadLogs()

      if (hasDisplay.value) {
        await loadDisplay()
        if (!current.isCurrent()) return
      }
    } else {
      error.value = t('pluginDetail.notFound')
    }
  } catch (err: any) {
    if (!current.isCurrent()) return
    error.value = err.errorDescription || t('plugins.loadError')
    current.notify.error(err, t('plugins.loadError'))
  } finally {
    if (!current.isCurrent()) return
    loading.value = false
  }
}

const loadDisplay = async () => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!plugin.value) return

  loadingDisplay.value = true

  try {
    const response = await pluginApi.getDisplay(id, current.requestOptions)
    if (!current.isCurrent()) return
    displayContent.value = response.data
  } catch (err: any) {
    if (!current.isCurrent()) return
    console.warn('Failed to load plugin display:', err)
  } finally {
    if (!current.isCurrent()) return
    loadingDisplay.value = false
  }
}

const refreshDisplay = async () => {
  await loadDisplay()
}

const loadLogs = async () => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!plugin.value) return
  loadingLogs.value = true
  try {
    const res = await pluginApi.getLogs(id, 50, current.requestOptions)
    if (!current.isCurrent()) return
    logs.value = res.data || []
  } catch (err) {
    if (!current.isCurrent()) return
    console.warn('Failed to load logs', err)
  } finally {
    if (!current.isCurrent()) return
    loadingLogs.value = false
  }
}

const togglePlugin = async () => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!plugin.value) return

  togglingPlugin.value = true

  try {
    if (plugin.value.enabled) {
      await pluginApi.disable(id, current.requestOptions)
      if (!current.isCurrent()) return
      current.notify.success(t('plugins.disabledSuccess', { name: plugin.value.name }))
    } else {
      await pluginApi.enable(id, current.requestOptions)
      if (!current.isCurrent()) return
      current.notify.success(t('plugins.enabledSuccess', { name: plugin.value.name }))
    }


    await loadPlugin()
    if (!current.isCurrent()) return
  } catch (err: any) {
    if (!current.isCurrent()) return
    current.notify.error(err, t('plugins.toggleError', { action: plugin.value.enabled ? t('common.disable') : t('common.enable') }))
  } finally {
    if (!current.isCurrent()) return
    togglingPlugin.value = false
  }
}

const startEdit = () => {
  if (!uiHost.value.isCurrent()) return
  configSaveError.value = null
  editMode.value = true
}

const cancelEdit = () => {
  editMode.value = false
}






const reloadConfig = async (): Promise<void> => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  try {
    const response = await pluginApi.getConfig(id, current.requestOptions)
    if (!current.isCurrent()) return
    config.value = response.data
  } catch (err: unknown) {
    if (!current.isCurrent()) return
    current.notify.error(err, t('pluginDetail.configReloadFailed'))
  }
}


const onEditorSave = async (yaml: string) => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!plugin.value || savingConfig.value) return

  savingConfig.value = true

  try {
    await pluginApi.updateConfig(id, yaml, current.requestOptions)
    if (!current.isCurrent()) return



    configSaveError.value = null
    editMode.value = false
    current.notify.success(t('pluginDetail.configSaved'))
    await reloadConfig()
    if (!current.isCurrent()) return
  } catch (err: unknown) {
    if (!current.isCurrent()) return




    if (hasPackageConfigEditor.value) {
      const status = err instanceof ApiError ? err.statusCode : undefined
      configSaveError.value =
        status === 400
          ? t('pluginDetail.configInvalid')
          : status === 409
            ? t('pluginDetail.configConflict')
            : status === 503
              ? t('pluginDetail.configUnavailable')
              : t('pluginDetail.configSaveFailed')
    } else {
      current.notify.error(err, t('pluginDetail.configSaveFailed'))
    }
  } finally {
    if (!current.isCurrent()) return
    savingConfig.value = false
  }
}


const startEditingName = () => {
  if (!uiHost.value.isCurrent()) return
  if (plugin.value) {
    editedName.value = plugin.value.name
    editingName.value = true
    nextTick(() => {
      nameInput.value?.focus()
    })
  }
}

const saveName = async () => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!editedName.value || !plugin.value) return

  savingName.value = true
  try {
    await pluginApi.updateName(id, editedName.value, current.requestOptions)
    if (!current.isCurrent()) return
    editingName.value = false
    current.notify.success(t('plugins.nameUpdated'))

    await loadPlugin()
    if (!current.isCurrent()) return
  } catch (err: any) {
    if (!current.isCurrent()) return
    current.notify.error(err, t('plugins.nameUpdateError'))
  } finally {
    if (!current.isCurrent()) return
    savingName.value = false
  }
}

const cancelEditName = () => {
  editingName.value = false
  editedName.value = ''
}


const uploadIcon = async (file: File) => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!plugin.value) return

  uploadingIcon.value = true
  try {
    await pluginApi.uploadImage(id, file, current.requestOptions)
    if (!current.isCurrent()) return
    current.notify.success(t('plugins.iconUploaded'))

    await loadPlugin()
    if (!current.isCurrent()) return
  } catch (err: any) {
    if (!current.isCurrent()) return
    current.notify.error(err, t('plugins.iconUploadError'))
  } finally {
    if (!current.isCurrent()) return
    uploadingIcon.value = false
  }
}

const deleteIcon = async () => {
  const current = uiHost.value; const id = pluginId.value
  if (!current.isCurrent()) return
  if (!plugin.value) return

  try {
    await pluginApi.deleteImage(id, current.requestOptions)
    if (!current.isCurrent()) return
    current.notify.success(t('plugins.iconDeleted'))

    await loadPlugin()
    if (!current.isCurrent()) return
  } catch (err: any) {
    if (!current.isCurrent()) return
    current.notify.error(err, t('plugins.iconDeleteError'))
  }
}


const confirmDelete = async () => {


  const host = uiHost.value
  const id = pluginId.value
  if (!host.isCurrent() || !plugin.value || deleting.value) return
  const name = plugin.value.name

  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('plugins.deleteConfirm', { name }),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })
  if (!confirmed || !host.isCurrent()) return

  deleting.value = true
  try {
    await pluginApi.deletePlugin(id, host.requestOptions)
    if (!host.isCurrent()) return
    host.notify.success(t('plugins.deleteSuccess', { name }))
    await router.push('/plugins')
    if (!host.isCurrent()) return
  } catch (err: any) {
    if (!host.isCurrent()) return
    host.notify.error(err, t('plugins.deleteError'))
  } finally {
    if (host.isCurrent()) deleting.value = false
  }
}

const clearContext = () => {
  plugin.value = null; config.value = ''; displayContent.value = ''; logs.value = []
  editMode.value = false; editingName.value = false; editedName.value = ''
  savingConfig.value = false; savingName.value = false; uploadingIcon.value = false
  loading.value = false; loadingDisplay.value = false; loadingLogs.value = false
  togglingPlugin.value = false; configSaveError.value = null; error.value = null
  deleting.value = false
}
watch(pluginId, () => {
  uiHost.value.dispose(); clearContext()
  uiHost.value = createPluginUiHost({ ownerId: authStore.user?.id ?? 0 })
  uiHost.value.signal.addEventListener('abort', clearContext, { once: true })
  void loadPlugin()
}, { immediate: true, flush: 'sync' })
</script>

<style scoped>

.plugin-detail {
  min-width: 0;
}

.plugin-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}


.plugin-content :deep(.section) {
  margin-bottom: 0;
}

.loading-container {
  display: flex;
  justify-content: center;
  padding: var(--space-6);
}


.error-container {
  display: flex;
  justify-content: center;
  padding: var(--space-6);
}

.error-message {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  width: 100%;
  max-width: 520px;
  padding: var(--space-5);
}


.plugin-name {
  display: block;
  min-width: 0;
  overflow-wrap: anywhere;
}

.name-input {
  max-width: 420px;
  font-family: var(--font-display);
  font-size: var(--text-2xl);
  font-weight: 600;
}


.back-row {
  margin-top: calc(var(--space-6) * -1);
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--ink-3);
  text-decoration: none;
  transition: var(--transition-interactive);
}

.back-link:hover {
  color: var(--ink-1);
}


.dossier {
  display: flex;
  align-items: flex-start;
  gap: var(--space-5);
}

.plugin-icon-large {
  flex-shrink: 0;
}

.dossier-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.status-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}


.meta-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-3) var(--space-5);
  margin: 0;
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line-2);
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.meta-list dt {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.meta-list dd {
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--ink-1);
  word-break: break-word;
}

.plugin-website {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--accent-strong);
  text-decoration: none;
  word-break: break-all;
}

.plugin-website:hover {
  color: var(--color-primary-hover);
}

.capabilities-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line-2);
}



.config-unavailable-hint {
  margin: 0 0 var(--space-4);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line-1);
  border-left: 3px solid var(--tone-danger);
  border-radius: var(--radius-sm);
  background-color: var(--tone-danger-bg);
  font-family: var(--font-body);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
  color: var(--tone-danger-text);
}

.config-display {
  min-width: 0;
}

.config-content {
  margin: 0;
  max-height: 400px;
  overflow-y: auto;
  padding: var(--space-3);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  background-color: var(--paper-sunken);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
  color: var(--ink-1);
  white-space: pre-wrap;
  word-break: break-all;
}


.config-save-error {
  margin: var(--space-3) 0 0;
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--tone-danger-text);
}

.no-config,
.no-display {
  margin: 0;
  padding: var(--space-4);
  border: 1px dashed var(--line-2);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  text-align: center;
  color: var(--ink-3);
}


.display-content {
  min-width: 0;
}


.logs-table-wrap {
  overflow-x: auto;
}

.logs-table td {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--ink-2);
}

.log-error {
  color: var(--tone-danger-text);
  word-break: break-word;
}


.danger-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);
}

.danger-text {
  min-width: 0;
}

@media (max-width: 768px) {
  .dossier {
    flex-direction: column;
  }

  .danger-card {
    flex-direction: column;
    align-items: flex-start;
  }

  .danger-card :deep(.btn) {
    width: 100%;
  }
}
</style>

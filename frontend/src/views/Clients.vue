<template>
  <Layout>
    <div class="clients">
      <UiPageHeader
        :eyebrow="$t('clients.eyebrow')"
        :title="$t('common.clients')"
        :subtitle="$t('clients.subtitle')"
      >
        <template #meta>
          <span>{{ clients.length }}</span>
        </template>
        <template #actions>
          <UiButton class="create-btn" variant="accent" @click="showCreateModal = true">
            <Plus :size="14" aria-hidden="true" />
            <span>{{ $t('clients.add') }}</span>
          </UiButton>
        </template>
      </UiPageHeader>

      <div v-if="loading" class="loading-container">
        <LoadingSpinner :text="$t('clients.loadingClients')" />
      </div>

      <p v-else-if="listError" class="banner banner-danger" role="alert">{{ listError }}</p>

      <div v-else class="clients-grid">

        <article
          v-for="client in clients"
          :key="client.id"
          class="card card-ticket client-card"
          :class="`card-stripe-${statusTone(client.tokenStatus)}`"
        >
          <header class="card-header client-card-head">
            <div class="card-header-text">
              <h3 class="card-title">{{ client.name }}</h3>
              <p class="card-subtitle client-device">{{ client.deviceModel || $t('clients.noDeviceModel') }}</p>
            </div>
            <div class="card-actions">

              <UiBadge class="platform-badge" :tone="platformTone(client.platform)" mono>
                {{ getPlatformText(client.platform) }}
              </UiBadge>
            </div>
          </header>



          <div class="card-body client-card-meta">
            <dl class="meta-list">
              <div class="meta-item">
                <dt>{{ $t('clients.metaId') }}</dt>
                <dd>{{ client.id }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('clients.tokenStatus') }}</dt>
                <dd>
                  <UiBadge :tone="statusTone(client.tokenStatus)" dot>
                    {{ $t(`clients.status.${client.tokenStatus || 'active'}`) }}
                  </UiBadge>
                </dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('clients.metaCreated') }}</dt>
                <dd>{{ formatDate(createdAtOf(client)) || $t('common.never') }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('clients.lastUsed') }}</dt>
                <dd>{{ formatDate(client.lastUsed || '') || $t('common.never') }}</dd>
              </div>
            </dl>
          </div>

          <footer class="card-footer client-actions">
            <UiButton class="edit-btn" variant="secondary" size="sm" @click="editClient(client)">
              <Pencil :size="14" aria-hidden="true" />
              <span>{{ $t('common.edit') }}</span>
            </UiButton>
            <UiButton class="delete-btn" variant="danger" size="sm" @click="deleteClient(client.id)">
              <Trash2 :size="14" aria-hidden="true" />
              <span>{{ $t('common.delete') }}</span>
            </UiButton>
          </footer>
        </article>
      </div>

      <EmptyState
        v-if="!loading && !listError && clients.length === 0"
        type="clients"
        :eyebrow="$t('clients.emptyEyebrow')"
        :title="$t('clients.noClients')"
        :description="$t('clients.emptyDescription')"
      />

      <CreateClientModal
        v-if="showCreateModal"
        @close="showCreateModal = false"
        @created="reloadClients"
      />
      <EditClientModal
        v-if="showEditModal && editingClient"
        :client="editingClient"
        @close="showEditModal = false"
        @updated="reloadClients"
      />
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import EmptyState from '@/components/EmptyState.vue'
import Layout from '@/components/Layout.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import type { UiTone } from '@/components/ui/types'
import { clientApi } from '@/services/api'
import CreateClientModal from '@/components/CreateClientModal.vue'
import EditClientModal from '@/components/EditClientModal.vue'
import { showSuccess, showError } from '@/utils/errorHandler'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { formatDate } from '@/utils/datetime'
import { useElevatedAction, isElevationCancelled } from '@/composables/useElevatedAction'
import { getClientPlatformLabels } from '@/plugins/catalog'
import type { Client } from '@/types'

const { t } = useI18n()
const { confirm: confirmDialog } = useConfirmDialog()
const { withElevation } = useElevatedAction()

const clients = ref<Client[]>([])
const loading = ref(true)
const listError = ref<string | null>(null)
const showCreateModal = ref(false)
const showEditModal = ref(false)
const editingClient = ref<Client | null>(null)






const clientPlatformLabels = getClientPlatformLabels()

const getPlatformText = (platform?: string): string => {
  if (platform === 'web') return 'Web'
  if (!platform || platform === 'unknown') return t('clients.unknown')
  const labelKey = clientPlatformLabels[platform]
  return labelKey === undefined ? t('clients.platformUnavailable') : t(labelKey)
}


const platformTone = (platform?: string): UiTone => {
  if (platform === 'web' || !platform || platform === 'unknown') return 'info'
  return clientPlatformLabels[platform] === undefined ? 'warning' : 'info'
}


const STATUS_TONES: Record<string, UiTone> = {
  active: 'success',
  inactive: 'warning',
  invalid: 'danger',
  expired: 'neutral'
}

const statusTone = (status?: string): UiTone => STATUS_TONES[status ?? 'active'] ?? 'neutral'

const createdAtOf = (client: Client): string | null => client.createdAt ?? null

const loadClients = async () => {
  listError.value = null
  try {
    const res = await clientApi.getClients()
    clients.value = res.data || []
  } catch (err) {
    console.error('Failed to load clients:', err)
    listError.value = t('clients.loadError')
  } finally {
    loading.value = false
  }
}

const reloadClients = async () => {
  loading.value = true
  await loadClients()
}

const editClient = (client: Client) => {
  editingClient.value = client
  showEditModal.value = true
}

const deleteClient = async (id: number) => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('clients.deleteConfirm'),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })

  if (confirmed) {
    try {

      await withElevation(() => clientApi.deleteClient(id))
      showSuccess(t('clients.deleteSuccess'))
      await reloadClients()
    } catch (err: any) {

      if (!isElevationCancelled(err)) {
        console.error('Failed to delete client:', err)
        showError(err, t('clients.deleteError'))
      }
    }
  }
}

onMounted(() => {
  loadClients()
})
</script>

<style scoped>


.banner {
  margin: 0 0 var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--line-1);
  border-left-width: 3px;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.banner-danger {
  background-color: var(--tone-danger-bg);
  border-left-color: var(--tone-danger);
  color: var(--tone-danger-text);
}

.loading-container {
  display: flex;
  justify-content: center;
  padding: var(--space-8);
}

.clients-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: var(--space-4);
  align-items: stretch;
}


.client-card {
  display: flex;
  flex-direction: column;
  transition: var(--transition-interactive);
}

.client-card:hover {
  box-shadow: var(--shadow-md);
}

.client-card-head {
  align-items: flex-start;
  gap: var(--space-4);
}

.client-device {
  line-height: var(--leading-normal);
}

.client-card-meta {
  flex: 1;
}


.meta-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3) var(--space-5);
  margin: 0;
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

.client-actions {
  justify-content: stretch;
  gap: var(--space-2);
}

.client-actions :deep(.btn) {
  flex: 1;
  min-width: 0;
  padding: 0 var(--space-2);
}

.client-actions :deep(.btn span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .clients-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .meta-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

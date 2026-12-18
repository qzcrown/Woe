<template>
  <Layout>
    <div class="users">
      <UiPageHeader
        :eyebrow="$t('users.eyebrow')"
        :title="$t('common.users')"
        :subtitle="$t('users.subtitle')"
      >
        <template #meta>
          <span>{{ users.length }}</span>
        </template>
        <template #actions>
          <UiButton class="create-btn" variant="accent" @click="showCreateModal = true">
            <Plus :size="14" aria-hidden="true" />
            <span>{{ $t('users.add') }}</span>
          </UiButton>
        </template>
      </UiPageHeader>

      <div v-if="loading" class="loading-container">
        <LoadingSpinner :text="$t('users.loadingUsers')" />
      </div>

      <p v-else-if="listError" class="banner banner-danger" role="alert">{{ listError }}</p>

      <div v-else class="users-list">

        <article
          v-for="user in users"
          :key="user.id"
          class="card card-ticket user-card"
          :class="`card-stripe-${stripeTone(user)}`"
        >
          <header class="card-header user-header">
            <div class="user-info">
              <UserAvatar :user="user" size="medium" :show-tooltip="true" />
              <div class="card-header-text user-text">
                <h3 class="card-title">{{ user.nickname || user.name }}</h3>
                <p class="card-subtitle user-email">{{ user.email }}</p>
                <div class="user-badges">
                  <UiBadge :tone="user.admin ? 'accent' : 'neutral'">
                    {{ user.admin ? $t('users.administrator') : $t('users.user') }}
                  </UiBadge>
                  <UiBadge :tone="user.disabled ? 'warning' : 'success'" dot>
                    {{ user.disabled ? $t('users.disabled') : $t('users.enabled') }}
                  </UiBadge>
                  <UiBadge mono>{{ user.id }}</UiBadge>
                </div>
                <p v-if="user.description" class="user-description">{{ user.description }}</p>
              </div>
            </div>
            <div class="card-actions user-actions">
              <UiButton
                class="toggle-btn"
                variant="secondary"
                size="sm"
                :aria-expanded="expandedUsers.has(user.id)"
                @click="toggleUserDetails(user.id)"
              >
                <ChevronUp v-if="expandedUsers.has(user.id)" :size="14" aria-hidden="true" />
                <ChevronDown v-else :size="14" aria-hidden="true" />
                <span>{{ expandedUsers.has(user.id) ? $t('users.hideDetails') : $t('users.showDetails') }}</span>
              </UiButton>
              <UiButton class="edit-btn" variant="secondary" size="sm" @click="editUser(user)">
                <Pencil :size="14" aria-hidden="true" />
                <span>{{ $t('common.edit') }}</span>
              </UiButton>
              <UiButton
                class="disable-btn"
                :variant="user.disabled ? 'accent' : 'secondary'"
                size="sm"
                @click="toggleUserDisabled(user)"
              >
                {{ user.disabled ? $t('common.enable') : $t('common.disable') }}
              </UiButton>
              <UiButton class="delete-btn" variant="danger" size="sm" @click="deleteUser(user.id)">
                <Trash2 :size="14" aria-hidden="true" />
                <span>{{ $t('common.delete') }}</span>
              </UiButton>
            </div>
          </header>

          <div v-if="expandedUsers.has(user.id)" class="user-details">
            <div v-if="loadingDetails.has(user.id)" class="details-loading">
              {{ $t('common.loading') }}
            </div>
            <div v-else class="details-content">

              <UiCard class="detail-section" :title="$t('users.sectionBasic')" stripe="info" ticket>
                <dl class="meta-list">
                  <div class="meta-item">
                    <dt>{{ $t('users.metaId') }}</dt>
                    <dd>{{ user.id }}</dd>
                  </div>
                  <div class="meta-item">
                    <dt>{{ $t('common.username') }}</dt>
                    <dd>{{ user.name }}</dd>
                  </div>
                  <div class="meta-item">
                    <dt>{{ $t('users.email') }}</dt>
                    <dd>{{ user.email }}</dd>
                  </div>
                  <div class="meta-item">
                    <dt>{{ $t('users.administrator_label') }}</dt>
                    <dd>{{ user.admin ? $t('common.yes') : $t('common.no') }}</dd>
                  </div>
                </dl>
              </UiCard>


              <UiCard class="detail-section" ticket>
                <template #header>
                  <h3 class="card-title">
                    {{ $t('common.applications') }} ({{ getUserDetails(user.id)?.applications?.length || 0 }})
                  </h3>
                </template>
                <div v-if="getUserDetails(user.id)?.applications?.length" class="detail-list">
                  <div v-for="app in getUserDetails(user.id)?.applications" :key="app.id" class="detail-item">
                    <span class="item-name">{{ app.name }}</span>
                    <span class="item-desc">{{ app.description || $t('users.noDescription') }}</span>
                  </div>
                </div>
                <p v-else class="empty-detail">{{ $t('users.noApplications') }}</p>
              </UiCard>


              <UiCard class="detail-section" ticket>
                <template #header>
                  <h3 class="card-title">
                    {{ $t('common.clients') }} ({{ getUserDetails(user.id)?.clients?.length || 0 }})
                  </h3>
                </template>
                <div v-if="getUserDetails(user.id)?.clients?.length" class="detail-list">
                  <div v-for="client in getUserDetails(user.id)?.clients" :key="client.id" class="detail-item">
                    <span class="item-name">{{ client.name }}</span>
                    <span class="item-desc">{{ client.lastUsed ? $t('users.lastUsedAt', { time: formatDate(client.lastUsed) }) : $t('users.neverUsed') }}</span>
                  </div>
                </div>
                <p v-else class="empty-detail">{{ $t('users.noClients') }}</p>
              </UiCard>


              <UiCard class="detail-section" ticket>
                <template #header>
                  <h3 class="card-title">
                    {{ $t('common.plugins') }} ({{ getUserDetails(user.id)?.plugins?.length || 0 }})
                  </h3>
                </template>
                <template #actions>
                  <UiButton
                    class="add-plugin-small-btn"
                    variant="secondary"
                    size="sm"
                    @click="openCreatePluginModal(user.id)"
                  >
                    <Plus :size="12" aria-hidden="true" />
                    <span>{{ $t('plugins.addPlugin') }}</span>
                  </UiButton>
                </template>
                <div v-if="getUserDetails(user.id)?.plugins?.length" class="detail-list">
                  <div v-for="plugin in getUserDetails(user.id)?.plugins" :key="plugin.id" class="detail-item">
                    <div class="item-info">
                      <span class="item-name">{{ plugin.name }}</span>
                      <UiBadge :tone="plugin.enabled ? 'success' : 'neutral'" dot>
                        {{ plugin.enabled ? $t('common.enabled') : $t('common.disabled') }}
                      </UiBadge>

                      <UiBadge
                        v-if="plugin.availability === 'unavailable'"
                        tone="warning"
                      >
                        {{ $t('plugins.unavailable') }}
                      </UiBadge>
                    </div>
                    <div class="item-actions">
                      <UiButton
                        class="edit-plugin-small-btn"
                        variant="secondary"
                        size="sm"
                        @click="openEditPluginModal(plugin)"
                      >
                        <Pencil :size="12" aria-hidden="true" />
                        <span>{{ $t('common.edit') }}</span>
                      </UiButton>
                      <UiButton
                        class="delete-plugin-small-btn"
                        variant="danger"
                        size="sm"
                        :loading="deletingUserPlugin?.userId === user.id && deletingUserPlugin?.pluginId === plugin.id"
                        :disabled="deletingUserPlugin?.userId === user.id && deletingUserPlugin?.pluginId === plugin.id"
                        @click="deleteUserPlugin(user.id, plugin.id, plugin.name)"
                      >
                        <Trash2 :size="12" aria-hidden="true" />
                        <span>{{ $t('common.delete') }}</span>
                      </UiButton>
                    </div>
                  </div>
                </div>
                <p v-else class="empty-detail">{{ $t('users.noPlugins') }}</p>
              </UiCard>


              <UiCard
                class="detail-section plugin-permissions-section"
                :title="$t('users.pluginPermissions')"
                :subtitle="$t('users.permissionsHint')"
                stripe="accent"
                ticket
              >
                <div class="plugin-permissions-list">
                  <label
                    v-for="plugin in availablePlugins"
                    :key="plugin.modulePath"
                    class="plugin-permission-item"
                  >
                    <input
                      type="checkbox"
                      :checked="userPermissions.get(user.id)?.has(plugin.modulePath)"
                      @change="togglePluginPermission(user.id, plugin.modulePath, $event)"
                    />
                    <span class="plugin-path">{{ plugin.name }}</span>
                  </label>
                </div>
                <UiButton
                  class="save-permissions-btn"
                  variant="accent"
                  size="sm"
                  :loading="savingPermissions.has(user.id)"
                  :disabled="savingPermissions.has(user.id)"
                  @click="savePluginPermissions(user.id)"
                >
                  {{ savingPermissions.has(user.id) ? $t('common.saving') : $t('common.save') }}
                </UiButton>
              </UiCard>


              <template v-if="canManageQuotas(authStore.user) && adminPanels.length > 0">
                <div
                  v-for="panel in adminPanels"
                  :key="`${panel.modulePath}-${pluginInstancesRevision}`"
                  class="detail-section plugin-panel-host"
                >
                  <component
                    :is="panel.component"
                    :user="user"
                    :namespace="panel.namespace"
                    :host="adminUiHost"
                  />
                </div>
              </template>


              <UiCard
                class="detail-section danger-section"
                :title="$t('users.sectionDanger')"
                :subtitle="$t('users.dangerDescription')"
                stripe="danger"
                ticket
              >
                <UiButton class="delete-btn" variant="danger" size="sm" @click="deleteUser(user.id)">
                  <Trash2 :size="14" aria-hidden="true" />
                  <span>{{ $t('common.delete') }}</span>
                </UiButton>
              </UiCard>
            </div>
          </div>
        </article>
      </div>

      <EmptyState
        v-if="!loading && !listError && users.length === 0"
        type="users"
        :eyebrow="$t('users.emptyEyebrow')"
        :title="$t('users.noUsers')"
        :description="$t('users.emptyDescription')"
      />

      <CreateUserModal
        v-if="showCreateModal"
        @close="showCreateModal = false"
        @created="reloadUsers"
      />
      <EditUserModal
        v-if="showEditModal && editingUser"
        :user="editingUser"
        @close="showEditModal = false"
        @updated="reloadUsers"
      />
      <CreatePluginModal
        :show="showCreatePluginModal"
        :targetUserId="selectedUserId"
        @close="showCreatePluginModal = false"
        @created="async () => {
          if (selectedUserId) {
            await loadUserDetails(selectedUserId)
          }
          // 实例增删会改变各管理面板可见的数据（如配额行），bump 触发面板重载
          bumpPluginInstancesRevision()
          showCreatePluginModal = false
        }"
      />
      <EditPluginModal
        v-if="editingPlugin"
        :show="showEditPluginModal && editingPlugin !== null"
        :plugin="editingPlugin"
        @close="showEditPluginModal = false"
        @updated="async () => {
          if (selectedUserId) {
            await loadUserDetails(selectedUserId)
          }
          // 实例启用状态变化会改变各管理面板可见的数据，bump 触发面板重载
          bumpPluginInstancesRevision()
          showEditPluginModal = false
        }"
      />
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from '@lucide/vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import EmptyState from '@/components/EmptyState.vue'
import Layout from '@/components/Layout.vue'
import CreateUserModal from '@/components/CreateUserModal.vue'
import EditUserModal from '@/components/EditUserModal.vue'
import CreatePluginModal from '@/components/CreatePluginModal.vue'
import EditPluginModal from '@/components/EditPluginModal.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import type { UiTone } from '@/components/ui/types'
import { userApi, pluginApi } from '@/services/api'
import { withElevationRetry } from '@/services/auth'
import { isElevationCancelled } from '@/composables/useElevatedAction'
import { showSuccess, showError } from '@/utils/errorHandler'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { formatDate } from '@/utils/datetime'
import { canManageQuotas } from '@/utils/quota'
import { getPluginAdminPanels } from '@/plugins/catalog'
import { createPluginUiHost } from '@/plugins/host'
import { useAuthStore } from '@/stores/auth'
import type { User, Application, Client, Plugin, AvailablePlugin } from '@/types'
import type { PluginUiHost } from '@/plugins/types'

const { t } = useI18n()
const { confirm: confirmDialog } = useConfirmDialog()
const authStore = useAuthStore()

interface UserDetails {
  applications: Application[]
  clients: Client[]
  plugins: Plugin[]
}


const availablePlugins = ref<AvailablePlugin[]>([])


const loadAvailablePlugins = async () => {
  try {
    const res = await pluginApi.getAvailablePlugins(adminUiHost.requestOptions)
    if (!adminUiHost.isCurrent()) return
    availablePlugins.value = res.data
  } catch (err) {
    console.error('Failed to load available plugins:', err)
  }
}

const users = ref<User[]>([])
const loading = ref(true)
const listError = ref<string | null>(null)
const showCreateModal = ref(false)
const showEditModal = ref(false)
const editingUser = ref<User | null>(null)
const expandedUsers = ref<Set<number>>(new Set())
const loadingDetails = ref<Set<number>>(new Set())
const userDetailsCache = reactive<Map<number, UserDetails>>(new Map())
const userPermissions = reactive<Map<number, Set<string>>>(new Map())
const savingPermissions = ref<Set<number>>(new Set())
const showCreatePluginModal = ref(false)
const selectedUserId = ref<number | undefined>(undefined)
const deletingUserPlugin = ref<{ userId: number; pluginId: number } | null>(null)
const showEditPluginModal = ref(false)
const editingPlugin = ref<Plugin | null>(null)


const adminPanels = getPluginAdminPanels()
const adminUiHost: PluginUiHost = createPluginUiHost({ ownerId: authStore.user?.id ?? 0 })
adminUiHost.signal.addEventListener('abort', () => {
  showCreatePluginModal.value = false; showEditPluginModal.value = false; editingPlugin.value = null
  availablePlugins.value = []; userDetailsCache.clear(); userPermissions.clear()
  expandedUsers.value = new Set(); loadingDetails.value = new Set(); savingPermissions.value = new Set()
  deletingUserPlugin.value = null
}, { once: true })

const pluginInstancesRevision = ref(0)
const bumpPluginInstancesRevision = () => {
  pluginInstancesRevision.value += 1
}


const stripeTone = (user: User): UiTone => {
  if (user.disabled) return 'warning'
  return user.admin ? 'accent' : 'neutral'
}

const loadUsers = async () => {
  listError.value = null
  try {

    const res = await withElevationRetry(() => userApi.getUsers())
    users.value = res.data || []
  } catch (err) {
    if (isElevationCancelled(err)) return
    console.error('Failed to load users:', err)
    listError.value = t('users.loadError')
  } finally {
    loading.value = false
  }
}

const reloadUsers = async () => {
  loading.value = true
  userDetailsCache.clear()
  expandedUsers.value.clear()
  await loadUsers()
}

const editUser = (user: User) => {
  editingUser.value = user
  showEditModal.value = true
}

const deleteUser = async (id: number) => {
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('users.deleteConfirm'),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })

  if (confirmed) {
    try {

      await withElevationRetry(() => userApi.deleteUser(id))
      showSuccess(t('users.deleteSuccess'))
      await reloadUsers()
    } catch (err: any) {
      if (isElevationCancelled(err)) return
      console.error('Failed to delete user:', err)
      showError(err, t('users.deleteError'))
    }
  }
}

const toggleUserDisabled = async (user: User) => {
  const newDisabledStatus = !user.disabled
  const action = newDisabledStatus ? t('users.disable') : t('users.enable')
  const actionPast = newDisabledStatus ? t('users.disabled') : t('users.enabled')

  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: `${action} ${user.nickname || user.name}?`,
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'warning'
  })

  if (!confirmed) {
    return
  }

  try {
    await userApi.setUserDisabled(user.id, newDisabledStatus)
    const index = users.value.findIndex(u => u.id === user.id)
    if (index !== -1) {
      users.value[index] = { ...user, disabled: newDisabledStatus }
    }
    showSuccess(`${user.nickname || user.name} ${actionPast}`)
  } catch (err: any) {
    console.error('Failed to toggle user disabled status:', err)
    showError(err, t('users.toggleDisabledError'))
  }
}

const toggleUserDetails = async (userId: number) => {
  if (!adminUiHost.isCurrent()) return
  if (expandedUsers.value.has(userId)) {
    expandedUsers.value.delete(userId)
    expandedUsers.value = new Set(expandedUsers.value)
  } else {
    expandedUsers.value.add(userId)
    expandedUsers.value = new Set(expandedUsers.value)

    if (!userDetailsCache.has(userId)) {
      await loadUserDetails(userId)
    }
  }
}

const loadUserDetails = async (userId: number) => {
  if (!adminUiHost.isCurrent()) return
  loadingDetails.value.add(userId)
  loadingDetails.value = new Set(loadingDetails.value)

  try {
    const [appsRes, clientsRes, pluginsRes, permissionsRes] = await Promise.all([
      userApi.getUserApplications(userId, adminUiHost.requestOptions),
      userApi.getUserClients(userId, adminUiHost.requestOptions),
      userApi.getUserPlugins(userId, adminUiHost.requestOptions),
      userApi.getPluginPermissions(userId, adminUiHost.requestOptions)
    ])

    if (!adminUiHost.isCurrent()) return
    userDetailsCache.set(userId, {
      applications: appsRes.data || [],
      clients: clientsRes.data || [],
      plugins: pluginsRes.data || []
    })


    userPermissions.set(userId, new Set(permissionsRes.data || []))
  } catch (err) {
    if (!adminUiHost.isCurrent()) return
    console.error('Failed to load user details:', err)
    userDetailsCache.set(userId, {
      applications: [],
      clients: [],
      plugins: []
    })
    userPermissions.set(userId, new Set())
  } finally {
    if (!adminUiHost.isCurrent()) return
    loadingDetails.value.delete(userId)
    loadingDetails.value = new Set(loadingDetails.value)
  }
}

const togglePluginPermission = (userId: number, pluginPath: string, event: Event) => {
  if (!adminUiHost.isCurrent()) return
  const checkbox = event.target as HTMLInputElement
  const permissions = userPermissions.get(userId) || new Set()

  if (checkbox.checked) {
    permissions.add(pluginPath)
  } else {
    permissions.delete(pluginPath)
  }

  userPermissions.set(userId, new Set(permissions))
}

const savePluginPermissions = async (userId: number) => {
  if (!adminUiHost.isCurrent() || savingPermissions.value.has(userId)) return
  savingPermissions.value.add(userId)
  savingPermissions.value = new Set(savingPermissions.value)

  try {
    const permissions = userPermissions.get(userId) || new Set()
    await userApi.updatePluginPermissions(userId, Array.from(permissions), adminUiHost.requestOptions)
    if (!adminUiHost.isCurrent()) return
    adminUiHost.notify.success(t('users.permissionsSaved'))
  } catch (err: any) {
    adminUiHost.notify.error(err, t('users.permissionsSaveError'))
  } finally {
    if (!adminUiHost.isCurrent()) return
    savingPermissions.value.delete(userId)
    savingPermissions.value = new Set(savingPermissions.value)
  }
}

const getUserDetails = (userId: number): UserDetails | undefined => {
  return userDetailsCache.get(userId)
}

const openCreatePluginModal = (userId: number) => {
  selectedUserId.value = userId
  if (!adminUiHost.isCurrent()) return
  showCreatePluginModal.value = true
}

const deleteUserPlugin = async (userId: number, pluginId: number, pluginName: string) => {
  if (!adminUiHost.isCurrent()) return
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('plugins.deleteConfirm', { name: pluginName }),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })

  if (!confirmed || !adminUiHost.isCurrent()) return

  deletingUserPlugin.value = { userId, pluginId }
  try {
    if (!adminUiHost.isCurrent()) return
    await pluginApi.deletePlugin(pluginId, adminUiHost.requestOptions)
    if (!adminUiHost.isCurrent()) return
    showSuccess(t('plugins.deleteSuccess', { name: pluginName }))
    await loadUserDetails(userId)
    if (!adminUiHost.isCurrent()) return

    bumpPluginInstancesRevision()
  } catch (err: any) {
    adminUiHost.notify.error(err, t('plugins.deleteError'))
  } finally {
    if (adminUiHost.isCurrent()) deletingUserPlugin.value = null
  }
}

const openEditPluginModal = (plugin: Plugin) => {
  if (!adminUiHost.isCurrent()) return
  editingPlugin.value = plugin
  showEditPluginModal.value = true
}

onMounted(async () => {
  await loadUsers()
  await loadAvailablePlugins()
})

onUnmounted(() => {
  adminUiHost.dispose()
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

.users-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}


.user-card {
  transition: var(--transition-interactive);
}

.user-card:hover {
  box-shadow: var(--shadow-md);
}

.user-header {
  align-items: flex-start;
  gap: var(--space-4);
}

.user-info {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

.user-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.user-email {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  word-break: break-all;
}

.user-badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.user-description {
  margin: var(--space-1) 0 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-style: italic;
  line-height: var(--leading-normal);
  color: var(--ink-2);
}

.user-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
}


.user-details {
  padding: var(--space-5);
  border-top: 1px dashed var(--line-2);
  background-color: var(--paper-sunken);
}

.details-loading {
  display: flex;
  justify-content: center;
  padding: var(--space-6);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.details-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: var(--space-4);
  align-items: start;
}

.detail-section {
  min-width: 0;
}

.plugin-permissions-section,
.plugin-panel-host,
.danger-section {
  grid-column: 1 / -1;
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

.detail-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.detail-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  background-color: var(--paper-canvas);
}

.item-info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  min-width: 0;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
}

.item-name {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--ink-1);
}

.item-desc {
  font-family: var(--font-body);
  font-size: var(--text-xs);
  color: var(--ink-3);
}

.empty-detail {
  margin: 0;
  padding: var(--space-3);
  border: 1px dashed var(--line-2);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-size: var(--text-sm);
  text-align: center;
  color: var(--ink-3);
}

.plugin-permissions-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.plugin-permission-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-sm);
  background-color: var(--paper-canvas);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.plugin-permission-item:hover {
  border-color: var(--line-3);
  background-color: var(--paper-hover);
}

.plugin-permission-item input[type='checkbox'] {
  width: 16px;
  height: 16px;
  accent-color: var(--accent);
  cursor: pointer;
}

.plugin-path {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  color: var(--ink-2);
}


.plugin-panel-host {
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--line-1);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-md);
  background-color: var(--paper-surface);
  box-shadow: var(--shadow-sm);
}

@media (max-width: 768px) {
  .user-header {
    flex-direction: column;
  }

  .user-actions {
    justify-content: flex-start;
  }

  .details-content {
    grid-template-columns: minmax(0, 1fr);
  }

  .meta-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

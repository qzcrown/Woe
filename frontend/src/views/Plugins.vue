<template>
  <Layout>
    <div class="plugins">
      <UiPageHeader
        :eyebrow="$t('plugins.eyebrow')"
        :title="$t('common.plugins')"
        :subtitle="$t('plugins.subtitle')"
      >
        <template #meta>
          <span>{{ plugins.length }}</span>
        </template>
        <template #actions>
          <UiButton class="refresh-btn" variant="secondary" :disabled="loading" @click="refreshPlugins">
            <RefreshCw :size="14" aria-hidden="true" :class="{ spinning: loading }" />
            <span>{{ loading ? $t('common.loading') : $t('common.refresh') }}</span>
          </UiButton>

          <UiButton v-if="isAdmin" class="create-btn" variant="accent" @click="showCreateModal = true">
            <Plus :size="14" aria-hidden="true" />
            <span>{{ $t('plugins.addPlugin') }}</span>
          </UiButton>
        </template>
      </UiPageHeader>

      <p v-if="error" class="banner banner-danger" role="alert">{{ error }}</p>

      <div v-if="loading" class="loading-container">
        <LoadingSpinner :text="$t('plugins.loadingPlugins')" />
      </div>

      <div v-else-if="plugins.length === 0" class="empty-plugins">


        <EmptyState
          type="default"
          :eyebrow="$t('plugins.emptyEyebrow')"
          :title="$t('plugins.noPlugins')"
          :description="isAdmin ? $t('plugins.emptyHintAdmin') : $t('plugins.emptyHintUser')"
        >

          <template v-if="isAdmin" #actions>
            <button type="button" class="btn btn-accent empty-action-btn" @click="showCreateModal = true">
              {{ $t('plugins.addPlugin') }}
            </button>
          </template>
        </EmptyState>
      </div>

      <div v-else class="plugins-grid">

        <article
          v-for="plugin in plugins"
          :key="plugin.id"
          class="card card-ticket plugin-card"
          :class="`card-stripe-${stripeTone(plugin)}`"
        >
          <header class="card-header plugin-card-head">
            <PluginIcon :name="plugin.name" :icon="plugin.icon" size="small" />
            <div class="card-header-text">
              <h3 class="card-title">{{ plugin.name }}</h3>
              <p class="card-subtitle plugin-description">{{ plugin.author || $t('plugins.noAuthor') }}</p>
            </div>
            <div class="card-actions">
              <UiBadge :tone="plugin.enabled ? 'success' : 'neutral'" dot>
                {{ plugin.enabled ? $t('common.enabled') : $t('common.disabled') }}
              </UiBadge>
              <UiBadge v-if="plugin.availability === 'unavailable'" tone="danger">
                {{ $t('plugins.unavailable') }}
              </UiBadge>
            </div>
          </header>

          <div class="card-body plugin-card-meta">
            <dl class="meta-list">
              <div class="meta-item">
                <dt>{{ $t('plugins.metaId') }}</dt>
                <dd>{{ plugin.id }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('plugins.metaModule') }}</dt>
                <dd>{{ plugin.modulePath }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('plugins.metaCapabilities') }}</dt>
                <dd>{{ plugin.capabilities?.length || 0 }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('plugins.metaLicense') }}</dt>
                <dd>{{ plugin.license || $t('common.unknown') }}</dd>
              </div>
            </dl>

            <div v-if="plugin.capabilities && plugin.capabilities.length" class="capabilities-list">
              <span v-for="capability in plugin.capabilities" :key="capability" class="badge badge-neutral badge-mono">
                {{ capability }}
              </span>
            </div>

            <a v-if="plugin.website" :href="plugin.website" target="_blank" rel="noreferrer" class="plugin-website">
              <span>{{ plugin.website }}</span>
              <ExternalLink :size="12" aria-hidden="true" />
            </a>
          </div>

          <footer class="card-footer plugin-actions">
            <router-link :to="`/plugins/${plugin.id}`" class="btn btn-secondary btn-sm details-btn">
              {{ $t('plugins.viewDetails') }}
            </router-link>
            <UiButton
              class="toggle-btn"
              :variant="plugin.enabled ? 'secondary' : 'accent'"
              size="sm"
              :loading="togglingPlugin === plugin.id"
              :disabled="togglingPlugin === plugin.id"
              @click="togglePlugin(plugin)"
            >
              {{ plugin.enabled ? $t('plugins.disable') : $t('plugins.enable') }}
            </UiButton>
          </footer>
        </article>
      </div>

      <CreatePluginModal
        :show="showCreateModal"
        :target-user-id="authStore.user?.id"
        @close="showCreateModal = false"
        @created="handleCreated"
      />
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ExternalLink, Plus, RefreshCw } from '@lucide/vue'
import Layout from '@/components/Layout.vue'
import EmptyState from '@/components/EmptyState.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import PluginIcon from '@/components/PluginIcon.vue'
import CreatePluginModal from '@/components/CreatePluginModal.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import type { UiTone } from '@/components/ui/types'
import { pluginApi } from '@/services/api'
import { createPluginUiHost } from '@/plugins/host'
import { useAuthStore } from '@/stores/auth'
import type { Plugin } from '@/types'

const { t } = useI18n()
const authStore = useAuthStore()
const isAdmin = computed(() => authStore.user?.admin === true)

const plugins = ref<Plugin[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const togglingPlugin = ref<number | null>(null)
const showCreateModal = ref(false)

const host = createPluginUiHost({ ownerId: authStore.user?.id ?? 0 })
host.signal.addEventListener('abort', () => { plugins.value = []; error.value = null; loading.value = false; togglingPlugin.value = null; showCreateModal.value = false }, { once: true })
onUnmounted(() => host.dispose())
const loadPlugins = async () => {
  if (!host.isCurrent()) return
  loading.value = true
  error.value = null

  try {
    const response = await pluginApi.getPlugins(host.requestOptions)
    if (!host.isCurrent()) return
    plugins.value = response.data || []
  } catch (err: any) {
    if (!host.isCurrent()) return
    error.value = err.errorDescription || t('plugins.loadError')
    host.notify.error(err, t('plugins.loadError'))
  } finally {
    if (host.isCurrent()) loading.value = false
  }
}

const refreshPlugins = () => {
  loadPlugins()
}


const stripeTone = (plugin: Plugin): UiTone => {
  if (plugin.availability === 'unavailable') return 'danger'
  return plugin.enabled ? 'success' : 'neutral'
}

const handleCreated = () => {
  showCreateModal.value = false
  loadPlugins()
}

const togglePlugin = async (plugin: Plugin) => {
  if (!host.isCurrent()) return
  togglingPlugin.value = plugin.id

  try {
    if (plugin.enabled) {
      await pluginApi.disable(plugin.id, host.requestOptions)
      host.notify.success(t('plugins.disabledSuccess', { name: plugin.name }))
    } else {
      await pluginApi.enable(plugin.id, host.requestOptions)
      host.notify.success(t('plugins.enabledSuccess', { name: plugin.name }))
    }


    await loadPlugins()
  } catch (err: any) {
    host.notify.error(err, t('plugins.toggleError', { action: plugin.enabled ? t('plugins.disable') : t('plugins.enable') }))
  } finally {
    if (host.isCurrent()) togglingPlugin.value = null
  }
}

onMounted(() => {
  loadPlugins()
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

.empty-plugins {
  padding: var(--space-2) 0;
}

.plugins-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: var(--space-4);
  align-items: stretch;
}


.plugin-card {
  display: flex;
  flex-direction: column;
  transition: var(--transition-interactive);
}

.plugin-card:hover {
  box-shadow: var(--shadow-md);
}

.plugin-card-head {
  align-items: center;
  gap: var(--space-4);
}

.plugin-description {
  margin: 0;
  line-height: var(--leading-normal);
}

.plugin-card-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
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

.capabilities-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px dashed var(--line-2);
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


.plugin-actions {
  justify-content: stretch;
  gap: var(--space-2);
}

.plugin-actions :deep(.btn) {
  flex: 1;
  min-width: 0;
  padding: 0 var(--space-2);
}

.plugin-actions :deep(.btn span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.refresh-btn .spinning {
  animation: plugin-refresh-spin 1s linear infinite;
}

@keyframes plugin-refresh-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .refresh-btn .spinning {
    animation: none;
  }
}

@media (max-width: 768px) {
  .plugins-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .meta-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<template>
  <Layout>
    <div class="dashboard">
      <UiPageHeader
        :eyebrow="$t('dashboard.eyebrow')"
        :title="$t('common.dashboard')"
        :subtitle="$t('dashboard.subtitle')"
      />


      <div class="stats-grid">
        <UiStat :label="$t('common.messages')" :value="stats.messages" tone="accent">
          <template #icon>
            <Mail :size="18" aria-hidden="true" />
          </template>
        </UiStat>

        <UiStat :label="$t('common.applications')" :value="stats.applications" tone="info">
          <template #icon>
            <AppWindow :size="18" aria-hidden="true" />
          </template>
        </UiStat>

        <UiStat :label="$t('common.clients')" :value="stats.clients" tone="success">
          <template #icon>
            <Smartphone :size="18" aria-hidden="true" />
          </template>
        </UiStat>

        <UiStat v-if="authStore.user?.admin" :label="$t('common.users')" :value="stats.users" tone="warning">
          <template #icon>
            <Users :size="18" aria-hidden="true" />
          </template>
        </UiStat>
      </div>

      <div class="dashboard-grid">

        <UiSection class="recent-section" :title="$t('dashboard.recentMessages')">
          <template #actions>
            <UiButton to="/messages" variant="ghost" size="sm">
              {{ $t('dashboard.viewAll') }}
            </UiButton>
          </template>

          <div class="slip-list">
            <article
              v-for="message in recentMessages"
              :key="message.id"
              class="card slip"
              :class="`card-stripe-${stripeTone(message.priority)}`"
              tabindex="0"
              role="button"
              :aria-label="message.title || $t('dashboard.recentMessages')"
              @click="openMessageDetail(message)"
              @keydown.enter.prevent="openMessageDetail(message)"
              @keydown.space.prevent="openMessageDetail(message)"
            >
              <div class="slip-head">
                <h3 class="slip-title">{{ message.title }}</h3>
                <span class="slip-time" :title="formatDateTime(message.date)">
                  {{ formatRelativeTime(message.date) }}
                </span>
              </div>
              <p class="slip-preview">{{ message.message }}</p>
              <div class="message-priority" :class="`priority-${getPriorityLevel(message.priority ?? 1)}`">
                {{ getPriorityLabel(message.priority, t) }}
              </div>
            </article>

            <div v-if="messagesStore.loading" class="slip-status">
              <LoadingSpinner :text="$t('common.loading')" />
            </div>
            <EmptyState
              v-if="!messagesStore.loading && recentMessages.length === 0"
              type="messages"
              :title="$t('dashboard.noMessages')"
            />
          </div>
        </UiSection>


        <UiSection :title="$t('dashboard.stats.serverStatus')">
          <div class="card status-panel">
            <div class="status-row">
              <span class="status-label">{{ $t('common.database') }}</span>
              <span class="status-value">
                <span
                  class="status-dot"
                  :class="systemStatus.database === 'green' ? 'is-ok' : 'is-error'"
                  aria-hidden="true"
                ></span>
                {{ (systemStatus.database || t('common.unknown')).toUpperCase() }}
              </span>
            </div>
            <div class="status-row">
              <span class="status-label">{{ $t('common.websocket') }}</span>
              <span class="status-value">
                <span class="status-dot" :class="wsConnected ? 'is-ok' : 'is-error'" aria-hidden="true"></span>
                {{ wsConnected ? t('common.connected').toUpperCase() : t('common.disconnected').toUpperCase() }}
              </span>
            </div>
            <div class="status-row">
              <span class="status-label">{{ $t('common.version') }}</span>
              <span class="status-value">{{ systemVersion.version || t('common.unknown') }}</span>
            </div>
            <div class="status-row">
              <span class="status-label">{{ $t('common.buildDate') }}</span>
              <span class="status-value">{{ formatDate(systemVersion.buildDate) || t('common.unknown') }}</span>
            </div>
          </div>
        </UiSection>
      </div>
    </div>

    <MessageDetailModal
      v-if="showDetailModal && selectedMessage"
      :message="selectedMessage"
      @close="closeMessageDetail"
      @deleted="handleMessageDeleted"
    />
  </Layout>
</template>

<script setup lang="ts">
import { getPriorityLevel, getPriorityLabel } from '@/utils/priority'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { AppWindow, Mail, Smartphone, Users } from '@lucide/vue'
import Layout from '@/components/Layout.vue'
import EmptyState from '@/components/EmptyState.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import MessageDetailModal from '@/components/MessageDetailModal.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import UiSection from '@/components/ui/UiSection.vue'
import UiStat from '@/components/ui/UiStat.vue'
import { useMessagesStore } from '@/stores/messages'
import { useAuthStore } from '@/stores/auth'
import { systemApi, applicationApi, clientApi, userApi, messageApi } from '@/services/api'
import { withElevationRetry } from '@/services/auth'
import { formatRelativeTime, formatDateTime, formatDate } from '@/utils/datetime'
import { wsService } from '@/services/websocket'
import type { Message } from '@/types'

const { t } = useI18n()

const messagesStore = useMessagesStore()
const authStore = useAuthStore()

const stats = ref({
  messages: 0,
  applications: 0,
  clients: 0,
  users: 0
})

const systemStatus = ref<any>({})
const systemVersion = ref<any>({})
const wsConnected = ref(false)
let statusPollingInterval: number | null = null

const showDetailModal = ref(false)
const selectedMessage = ref<Message | null>(null)

const openMessageDetail = (message: Message) => {
  selectedMessage.value = message
  showDetailModal.value = true
}

const closeMessageDetail = () => {
  showDetailModal.value = false
  selectedMessage.value = null
}

const handleMessageDeleted = () => {
  closeMessageDetail()
}

const recentMessages = computed(() => {
  return messagesStore.messages.slice(0, 5)
})


const stripeTone = (priority: number | undefined) => {
  const tones = ['info', 'neutral', 'warning', 'danger']
  return tones[getPriorityLevel(priority ?? 1)]
}


const loadDashboardData = async () => {
  try {

    await fetchSystemStatus()

    systemApi.getVersion()
      .then(res => {
        systemVersion.value = res.data
      })
      .catch(err => console.error('Error loading version info:', err))



    const results = await Promise.allSettled([
      applicationApi.getApplications(),
      clientApi.getClients(),
      withElevationRetry(() => userApi.getUsers())
    ])

    const [appsRes, clientsRes, usersRes] = results

    if (appsRes.status === 'fulfilled') {
      stats.value.applications = appsRes.value.data?.length || 0
    }

    if (clientsRes.status === 'fulfilled') {
      stats.value.clients = clientsRes.value.data?.length || 0
    }

    if (usersRes.status === 'fulfilled') {
      stats.value.users = usersRes.value.data?.length || 0
    }


    try {
      await messagesStore.fetchMessages({ limit: 20 })
    } catch (error) {
      console.error('Error loading recent messages:', error)
    }


    try {
      const countRes = await messageApi.getMessageCount()
      stats.value.messages = countRes.data.count
    } catch (error) {
      console.error('Error loading message count:', error)
      stats.value.messages = messagesStore.messages.length
    }

  } catch (error) {
    console.error('Error loading dashboard data:', error)
  }
}

const fetchSystemStatus = async () => {
  try {
    const res = await systemApi.getHealth()
    systemStatus.value = res.data
  } catch (err) {
    console.error('Error loading health status:', err)
  }
}

const handleWsStateChange = (state: 'disconnected' | 'connecting' | 'connected') => {
  wsConnected.value = state === 'connected'
}

onMounted(() => {
  loadDashboardData()
  wsService.onStateChange(handleWsStateChange)

  statusPollingInterval = window.setInterval(fetchSystemStatus, 30000)
})

onUnmounted(() => {
  wsService.offStateChange(handleWsStateChange)
  if (statusPollingInterval) {
    clearInterval(statusPollingInterval)
  }
})
</script>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-8);
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
}

.recent-section {
  margin-bottom: 0;
}


.slip-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.slip {
  padding: var(--space-4) var(--space-5);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.slip:hover {
  background-color: var(--paper-hover);
}

.slip:active {
  transform: translateY(1px);
}

.slip-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

.slip-title {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  font-size: var(--text-base);
  font-weight: 600;
  line-height: var(--leading-snug);
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-1);
}

.slip-time {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--ink-3);
}

.slip-preview {
  margin-bottom: var(--space-3);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--ink-2);
}

.message-priority {
  display: inline-block;
  padding: 2px var(--space-2);
  border-radius: var(--radius-pill);
  font-family: var(--font-display);
  font-size: var(--text-xs);
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}

.priority-0 { background: var(--color-priority-low-bg); color: var(--color-priority-low-text); }
.priority-1 { background: var(--color-priority-normal-bg); color: var(--color-priority-normal-text); }
.priority-2 { background: var(--color-priority-high-bg); color: var(--color-priority-high-text); }
.priority-3 { background: var(--color-priority-emergency-bg); color: var(--color-priority-emergency-text); }

.slip-status {
  display: flex;
  justify-content: center;
  padding: var(--space-6);
}


.status-panel {
  padding: var(--space-2) var(--space-5);
}

.status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) 0;
  border-bottom: 1px dashed var(--line-1);
}

.status-row:last-child {
  border-bottom: 0;
}

.status-label {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--ink-2);
}

.status-value {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  font-weight: 600;
  text-align: right;
  color: var(--ink-1);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  background-color: var(--line-3);
}

.status-dot.is-ok {
  background-color: var(--tone-success);
}

.status-dot.is-error {
  background-color: var(--tone-danger);
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

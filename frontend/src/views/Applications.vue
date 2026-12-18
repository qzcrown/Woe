<template>
  <Layout>
    <div class="applications">
      <UiPageHeader
        :eyebrow="$t('applications.eyebrow')"
        :title="$t('common.applications')"
        :subtitle="$t('applications.subtitle')"
      >
        <template #meta>
          <span>{{ visibleApplications.length }} / {{ applications.length }}</span>
        </template>
        <template #actions>
          <UiButton class="create-btn" variant="accent" @click="showCreateModal = true">
            <Plus :size="14" aria-hidden="true" />
            <span>{{ $t('applications.add') }}</span>
          </UiButton>
        </template>
      </UiPageHeader>

      <div v-if="loading" class="loading-container">
        <LoadingSpinner :text="$t('applications.loadingApplications')" />
      </div>

      <p v-else-if="listError" class="banner banner-danger" role="alert">{{ listError }}</p>

      <div v-else class="applications-grid">

        <article
          v-for="app in visibleApplications"
          :key="app.id"
          class="card card-ticket app-card"
          :class="`card-stripe-${stripeTone(app.defaultPriority)}`"
        >
          <header class="card-header app-card-head">
            <div class="app-icon-container" @click.stop>
              <ApplicationIcon
                :name="app.name"
                :image="app.image"
                :show-upload-overlay="true"
                :show-delete-button="true"
                @upload="(file) => uploadIcon(app.id, file)"
                @delete="() => deleteIcon(app.id)"
              />
            </div>
            <div
              class="card-header-text app-card-text"
              tabindex="0"
              role="link"
              @click="navigateToDetail(app.id)"
              @keydown.enter.prevent="navigateToDetail(app.id)"
              @keydown.space.prevent="navigateToDetail(app.id)"
            >
              <h3 class="card-title">{{ app.name }}</h3>
              <p class="card-subtitle app-description">{{ app.description || $t('applications.noDescription') }}</p>
            </div>
          </header>





          <div
            class="card-body app-card-meta"
            tabindex="0"
            role="link"
            @click="navigateToDetail(app.id)"
            @keydown.enter.prevent="navigateToDetail(app.id)"
            @keydown.space.prevent="navigateToDetail(app.id)"
          >
            <dl class="meta-list">
              <div class="meta-item">
                <dt>{{ $t('applications.metaId') }}</dt>
                <dd>{{ app.id }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('common.priority') }}</dt>
                <dd>
                  <span class="app-priority" :class="`priority-${getPriorityLevel(app.defaultPriority ?? 0)}`">
                    {{ getPriorityLabel(app.defaultPriority ?? 0, t) }}
                  </span>
                </dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('applications.lastPing') }}</dt>
                <dd>{{ formatDate(app.lastUsed || '') || $t('common.never') }}</dd>
              </div>
              <div class="meta-item">
                <dt>{{ $t('applications.metaToken') }}</dt>
                <dd>
                  <UiBadge :tone="hasLocalToken(app.id) ? 'success' : 'neutral'" mono dot>
                    {{ hasLocalToken(app.id) ? $t('applications.tokenCached') : $t('applications.tokenUnavailable') }}
                  </UiBadge>
                </dd>
              </div>
            </dl>
          </div>

          <footer class="card-footer app-actions">
            <UiButton class="edit-btn" variant="secondary" size="sm" @click="editApplication(app)">
              <Pencil :size="14" aria-hidden="true" />
              <span>{{ $t('common.edit') }}</span>
            </UiButton>
            <UiButton
              class="regenerate-btn"
              variant="secondary"
              size="sm"
              :disabled="isRegenerating()"
              :title="t('applications.regenerateToken')"
              @click="confirmRegenerateToken(app)"
            >
              <RefreshCw :size="14" aria-hidden="true" />
              <span>{{ $t('applications.regenerateAction') }}</span>
            </UiButton>
            <UiButton class="delete-btn" variant="danger" size="sm" @click="deleteApplication(app.id)">
              <Trash2 :size="14" aria-hidden="true" />
              <span>{{ $t('common.delete') }}</span>
            </UiButton>
          </footer>
        </article>


        <div
          v-if="showSentinel"
          ref="sentinelEl"
          class="sentinel-row"
          aria-hidden="true"
        ></div>
        <UiButton
          v-if="showLoadMore"
          class="load-more-btn"
          variant="secondary"
          @click="requestMore"
        >{{ $t('applications.loadMore') }}</UiButton>
      </div>

      <EmptyState
        v-if="!loading && !listError && applications.length === 0"
        type="applications"
        :eyebrow="$t('applications.emptyEyebrow')"
        :title="$t('applications.noApplications')"
        :description="$t('applications.emptyDescription')"
      />

      <RegeneratedTokenModal
        v-if="regeneratedToken"
        :key="regeneratedToken.token"
        :token="regeneratedToken.token"
        @close="regeneratedToken = null"
      />
      <CreateApplicationModal
        v-if="showCreateModal"
        @close="showCreateModal = false"
        @created="reloadApplications"
      />
      <EditApplicationModal
        v-if="showEditModal && editingApplication"
        :application="editingApplication"
        @close="showEditModal = false"
        @updated="reloadApplications"
      />
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Pencil, Plus, RefreshCw, Trash2 } from '@lucide/vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import EmptyState from '@/components/EmptyState.vue'
import Layout from '@/components/Layout.vue'
import ApplicationIcon from '@/components/ApplicationIcon.vue'
import CreateApplicationModal from '@/components/CreateApplicationModal.vue'
import RegeneratedTokenModal from '@/components/RegeneratedTokenModal.vue'
import EditApplicationModal from '@/components/EditApplicationModal.vue'
import UiBadge from '@/components/ui/UiBadge.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import { applicationApi } from '@/services/api'
import { authService, clientTokenStorageKey, parseAppTokenStorageKey } from '@/services/auth'
import { showError, showSuccess } from '@/utils/errorHandler'
import { resolveAppTokenState, type AppTokenState } from '@/utils/appToken'
import { isAppTokenRequestCurrent, type AppTokenRequestContext } from '@/utils/appTokenRequestGuard'
import { derivePublicForm } from '@/utils/enhancedToken'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import { formatDate } from '@/utils/datetime'
import { useElevatedAction, isElevationCancelled, ElevationCancelledError } from '@/composables/useElevatedAction'
import { getPriorityLevel, getPriorityLabel } from '@/utils/priority'
import type { Application } from '@/types'

const { t } = useI18n()
const router = useRouter()
const { confirm: confirmDialog } = useConfirmDialog()
const { withElevation } = useElevatedAction()


const PAGE_SIZE = 10

const MAX_CONCURRENT_DETAILS = 10



const applications = ref<Application[]>([])
const loading = ref(true)
const listError = ref<string | null>(null)
const showCreateModal = ref(false)

const regeneratedToken = ref<{ appId: number; token: string } | null>(null)
const showEditModal = ref(false)
const editingApplication = ref<Application | null>(null)

const visibleCount = ref(0)

const visibleApplications = computed<Application[]>(() =>
  applications.value.slice(0, visibleCount.value)
)

const hasMoreApps = computed(() => visibleApplications.value.length < applications.value.length)

const hasIntersectionObserver = typeof IntersectionObserver !== 'undefined'
const showSentinel = computed(() => hasIntersectionObserver && hasMoreApps.value)
const showLoadMore = computed(() => !hasIntersectionObserver && hasMoreApps.value)



const sentinelEl = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

let sentinelIntersecting = false




const tokenStates = reactive(new Map<number, AppTokenState>())

const resolvedIds = new Set<number>()

const inFlightIds = new Set<number>()

const regeneratingIds = reactive(new Set<number>())


let disposed = false

let pageGeneration = 0

const targetGenerations = new Map<number, number>()

let requestSequence = 0

const appGenerations = new Map<number, number>()

let listRequestSequence = 0

let batchRunning = false
let batchQueued = false

let recheckScheduled = false



const isRegenerating = (): boolean => regeneratingIds.size > 0 || regeneratedToken.value !== null

const navigateToDetail = (appId: number) => {
  router.push(`/applications/${appId}`)
}


const stripeTone = (priority: number | undefined) => {
  const tones = ['info', 'neutral', 'warning', 'danger']
  return tones[getPriorityLevel(priority ?? 0)]
}





const hasLocalToken = (appId: number): boolean => {
  const state = tokenStates.get(appId)
  return state?.kind === 'legacy' || state?.kind === 'valid'
}



const hasUsableSession = (): boolean => authService.getClientCredentialForRevocation() !== null





let contentSessionCredential: string | null = authService.getClientCredentialForRevocation()





const clearAccountContent = (): void => {

  showCreateModal.value = false
  showEditModal.value = false
  editingApplication.value = null
  applications.value = []
  visibleCount.value = 0
  tokenStates.clear()
  resolvedIds.clear()
  sentinelIntersecting = false
}

const scheduleOwnershipRecheck = (): void => {

  tokenStates.clear()
  if (recheckScheduled) return
  recheckScheduled = true
  void Promise.resolve().then(() => {
    recheckScheduled = false
    if (disposed || loading.value) return
    if (!hasUsableSession()) return
    resolvedIds.clear()
    queueDetailBatch()
  })
}








const onSessionChange = (): void => {
  regeneratedToken.value = null
  const current = authService.getClientCredentialForRevocation()
  if (current === null) {
    contentSessionCredential = null
    clearAccountContent()
    return
  }
  if (current !== contentSessionCredential) {
    contentSessionCredential = current
    clearAccountContent()
    void reloadApplications()
    return
  }
  scheduleOwnershipRecheck()
}

const onStorageChange = (event: StorageEvent): void => {


  const key = event.key
  if (key === null || key === clientTokenStorageKey()) {
    onSessionChange()
    return
  }
  const targetId = parseAppTokenStorageKey(key)
  if (targetId === null) return

  if (regeneratedToken.value?.appId === targetId) regeneratedToken.value = null
  if (!isWindowed(targetId)) return
  appGenerations.set(targetId, (appGenerations.get(targetId) ?? 0) + 1)
  tokenStates.delete(targetId)
  resolvedIds.delete(targetId)
  if (hasUsableSession()) queueDetailBatch()
}

const unsubscribeSessionChanges = authService.subscribeSessionChanges(onSessionChange)



const loadApplications = async (): Promise<void> => {
  listError.value = null
  const seq = ++listRequestSequence
  const capturedGeneration = pageGeneration
  const capturedSession = authService.getSessionRevision()
  const capturedClientToken = authService.getClientCredentialForRevocation()


  let committed = false


  let orphaned = false
  try {
    const res = await applicationApi.getApplications()
    const sessionChanged =
      authService.getSessionRevision() !== capturedSession ||
      authService.getClientCredentialForRevocation() !== capturedClientToken
    if (disposed || seq !== listRequestSequence || capturedGeneration !== pageGeneration || sessionChanged) {


      if (!disposed && seq === listRequestSequence) {
        orphaned = true
      }
      return
    }
    applications.value = res.data || []
    visibleCount.value = Math.min(PAGE_SIZE, applications.value.length)

    contentSessionCredential = capturedClientToken
    committed = true
  } catch (err) {
    console.error('Failed to load applications:', err)
    if (disposed || seq !== listRequestSequence || capturedGeneration !== pageGeneration) return
    const sessionChanged =
      authService.getSessionRevision() !== capturedSession ||
      authService.getClientCredentialForRevocation() !== capturedClientToken
    if (sessionChanged) orphaned = true

    if (!orphaned) listError.value = t('applications.loadError')
    applications.value = []
    tokenStates.clear()
    resolvedIds.clear()
    visibleCount.value = 0
  } finally {
    if (seq === listRequestSequence && !disposed) {
      loading.value = false
      if (orphaned && hasUsableSession()) {


        resolvedIds.clear()
        tokenStates.clear()
        sentinelIntersecting = false
        loading.value = true
        void loadApplications()
      } else if (committed && capturedGeneration === pageGeneration) {
        queueDetailBatch()
      }
    }
  }
}






const reloadApplications = async (): Promise<void> => {
  pageGeneration += 1
  resolvedIds.clear()
  tokenStates.clear()
  sentinelIntersecting = false
  loading.value = true
  await loadApplications()
}



const growWindow = (): void => {
  visibleCount.value = Math.min(visibleCount.value + PAGE_SIZE, applications.value.length)
}

const collectWindowTargets = (): number[] => {
  const targets: number[] = []

  const revealId = regeneratedToken.value?.appId
  if (revealId !== undefined && !resolvedIds.has(revealId) && !inFlightIds.has(revealId)) {
    targets.push(revealId)
  }
  for (const app of visibleApplications.value) {
    if (targets.length >= MAX_CONCURRENT_DETAILS) break
    if (resolvedIds.has(app.id) || inFlightIds.has(app.id) || targets.includes(app.id)) continue
    targets.push(app.id)
  }
  return targets
}

const isWindowed = (appId: number): boolean =>
  visibleApplications.value.some((app) => app.id === appId)

const queueDetailBatch = (): void => {
  batchQueued = true
  void runDetailBatches()
}

const runDetailBatches = async (): Promise<void> => {
  if (batchRunning) return
  batchRunning = true
  try {
    while (!disposed && !loading.value && (batchQueued || collectWindowTargets().length > 0)) {
      batchQueued = false
      const targets = collectWindowTargets()
      if (targets.length === 0) {

        if (sentinelIntersecting && hasMoreApps.value) {
          growWindow()
          batchQueued = true
          continue
        }
        break
      }

      await Promise.allSettled(targets.map((id) => fetchApplicationDetail(id)))
      await nextTick()
      if (!disposed && !loading.value && sentinelIntersecting && hasMoreApps.value) {

        growWindow()
        batchQueued = true
      }
    }
  } finally {
    batchRunning = false
  }
}


const requestMore = async (): Promise<void> => {
  if (disposed || loading.value || batchRunning) return
  if (!hasMoreApps.value) return
  growWindow()
  queueDetailBatch()
}




const currentContextOf = (captured: AppTokenRequestContext): AppTokenRequestContext => ({
  appId: captured.appId,
  pageGeneration,
  appGeneration: appGenerations.get(captured.appId) ?? 0,
  requestSequence: captured.requestSequence,
  sessionRevision: authService.getSessionRevision(),
  clientToken: authService.getClientCredentialForRevocation(),
  storedValue: authService.getAppTokenStorageSnapshot(captured.appId),
  disposed
})

const fetchApplicationDetail = async (appId: number): Promise<void> => {
  inFlightIds.add(appId)
  try {

    const capturedReveal = regeneratedToken.value?.appId === appId ? regeneratedToken.value : null
    const capturedStoredToken = authService.getAppToken(appId)?.token ?? null
    const capturedLocalToken = capturedReveal?.token ?? capturedStoredToken
    const captured: AppTokenRequestContext = {
      appId,
      pageGeneration,
      appGeneration: appGenerations.get(appId) ?? 0,
      requestSequence: ++requestSequence,
      sessionRevision: authService.getSessionRevision(),
      clientToken: authService.getClientCredentialForRevocation(),
      storedValue: authService.getAppTokenStorageSnapshot(appId),
      disposed: false
    }
    let serverToken: unknown
    let failed = false
    let failureStatusCode: number | undefined
    try {
      const res = await applicationApi.getApplication(appId)
      serverToken = res.data?.token
    } catch (err) {
      console.error(`Failed to load application ${appId}:`, err)
      failed = true
      failureStatusCode = (err as { statusCode?: number })?.statusCode
    }
    const current = currentContextOf(captured)

    if (failureStatusCode === 404 && !disposed && captured.pageGeneration === current.pageGeneration &&
        captured.sessionRevision === current.sessionRevision && captured.clientToken === current.clientToken) {
      targetGenerations.set(appId, (targetGenerations.get(appId) ?? 0) + 1)
      if (regeneratedToken.value?.appId === appId) regeneratedToken.value = null
      tokenStates.set(appId, { kind: 'unknown' })
      authService.removeAppTokenIfUnchanged(appId, captured.storedValue)
      resolvedIds.add(appId)
      return
    }
    if (!isAppTokenRequestCurrent(captured, current)) {


      if (!disposed && !loading.value && (isWindowed(appId) || regeneratedToken.value?.appId === appId)) {
        queueDetailBatch()
      }
      return
    }
    if (failed) {

      if (capturedReveal && regeneratedToken.value === capturedReveal) {
        resolvedIds.add(appId)
        return
      }


      tokenStates.set(appId, { kind: 'unknown' })
      resolvedIds.add(appId)
      return
    }
    const state = resolveAppTokenState(serverToken, capturedLocalToken)
    if (state.kind === 'invalid' && resolveAppTokenState(serverToken, capturedStoredToken).kind === 'invalid') {

      authService.removeAppTokenIfUnchanged(appId, captured.storedValue)
    }
    if (capturedReveal) {


      if (regeneratedToken.value === capturedReveal && state.kind === 'invalid') regeneratedToken.value = null
    } else {
      tokenStates.set(appId, state)
    }
    resolvedIds.add(appId)
  } finally {
    inFlightIds.delete(appId)
  }
}



const handleIntersect = (entries: IntersectionObserverEntry[]): void => {
  for (const entry of entries) {
    sentinelIntersecting = entry.isIntersecting
    if (entry.isIntersecting) void requestMore()
  }
}

watch(
  sentinelEl,
  (el, prev) => {
    if (prev && observer) observer.unobserve(prev)
    sentinelIntersecting = false
    if (el && hasIntersectionObserver) {
      if (!observer) {
        observer = new IntersectionObserver(handleIntersect)
      }
      observer.observe(el)
    }
  },
  { flush: 'post' }
)




interface RotationOwnership {
  appId: number
  targetGeneration: number
  sessionRevision: number
  clientToken: string | null
}

const isRotationOwnershipCurrent = (ownership: RotationOwnership): boolean =>
  !disposed &&
  ownership.sessionRevision === authService.getSessionRevision() &&
  ownership.clientToken === authService.getClientCredentialForRevocation() &&
  ownership.targetGeneration === (targetGenerations.get(ownership.appId) ?? 0)

const confirmRegenerateToken = async (app: Application): Promise<void> => {
  const ownership: RotationOwnership = {
    appId: app.id,
    targetGeneration: targetGenerations.get(app.id) ?? 0,
    sessionRevision: authService.getSessionRevision(),
    clientToken: authService.getClientCredentialForRevocation()
  }

  if (isRegenerating()) return
  regeneratingIds.add(ownership.appId)
  try {
    const confirmed = await confirmDialog({
      title: t('common.confirmDialog.title'),
      message: t('applicationDetail.regenerateWarning'),
      confirmText: t('common.confirmDialog.confirmButton'),
      cancelText: t('common.confirmDialog.cancelButton'),
      type: 'warning'
    })
    if (!confirmed) return

    if (!isRotationOwnershipCurrent(ownership)) return


    appGenerations.set(ownership.appId, (appGenerations.get(ownership.appId) ?? 0) + 1)
    tokenStates.set(ownership.appId, { kind: 'unknown' })

    let newToken: unknown

    let dispatchedStoredValue: string | null = null
    try {

      const res = await withElevation(() => {

        if (!isRotationOwnershipCurrent(ownership)) {
          throw new ElevationCancelledError()
        }
        dispatchedStoredValue = authService.getAppTokenStorageSnapshot(ownership.appId)
        return applicationApi.regenerateToken(ownership.appId)
      }, () => isRotationOwnershipCurrent(ownership))
      newToken = res.data?.regenerateToken?.token
    } catch (err) {
      if (isElevationCancelled(err)) return
      if (!isRotationOwnershipCurrent(ownership)) return
      showError(err as Error, t('applications.regenerateFailed'))

      resolvedIds.delete(ownership.appId)
      queueDetailBatch()
      return
    }


    if (!isRotationOwnershipCurrent(ownership)) return


    if (typeof newToken !== 'string' || derivePublicForm(newToken) === null) {
      showError(new Error('invalid regenerate token response'), t('applications.regenerateFailed'))
      return
    }



    const validationStoredValue = authService.getAppTokenStorageSnapshot(ownership.appId)
    if (validationStoredValue !== dispatchedStoredValue) {
      let matchesCurrentToken = false
      try {
        const current = await applicationApi.getApplication(ownership.appId)
        matchesCurrentToken = current.data?.token === derivePublicForm(newToken)
      } catch {

      }
      if (!isRotationOwnershipCurrent(ownership)) return
      if (!matchesCurrentToken || validationStoredValue !== authService.getAppTokenStorageSnapshot(ownership.appId)) {
        tokenStates.delete(ownership.appId)
        resolvedIds.delete(ownership.appId)
        queueDetailBatch()
        return
      }
    }


    appGenerations.set(ownership.appId, (appGenerations.get(ownership.appId) ?? 0) + 1)

    let stored = true
    try {
      authService.setAppToken(ownership.appId, newToken)
    } catch (err) {
      console.error('Failed to persist regenerated app token:', err)
      stored = false
    }

    tokenStates.delete(ownership.appId)
    regeneratedToken.value = { appId: ownership.appId, token: newToken }
    resolvedIds.add(ownership.appId)
    if (stored) {
      showSuccess(t('applications.regenerated'))
    } else {
      showError(new Error('app token storage failed'), t('applications.tokenStorageError'))
    }
  } finally {
    regeneratingIds.delete(ownership.appId)
  }
}



const editApplication = (app: Application) => {
  editingApplication.value = app
  showEditModal.value = true
}

const deleteApplication = async (id: number): Promise<void> => {
  const capturedSession = authService.getSessionRevision()
  const capturedClientToken = authService.getClientCredentialForRevocation()
  const confirmed = await confirmDialog({
    title: t('common.confirmDialog.title'),
    message: t('applications.deleteConfirm'),
    confirmText: t('common.confirmDialog.confirmButton'),
    cancelText: t('common.confirmDialog.cancelButton'),
    type: 'danger'
  })
  if (!confirmed) return
  if (disposed || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
  try {

    await withElevation(() => {
      if (disposed || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) {
        throw new ElevationCancelledError()
      }
      return applicationApi.deleteApplication(id)
    }, () => !disposed && capturedSession === authService.getSessionRevision() && capturedClientToken === authService.getClientCredentialForRevocation())
    if (disposed || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    targetGenerations.set(id, (targetGenerations.get(id) ?? 0) + 1)
    if (regeneratedToken.value?.appId === id) regeneratedToken.value = null
    authService.removeAppToken(id)
    showSuccess(t('applications.deleteSuccess'))
    await reloadApplications()
  } catch (err) {
    if (isElevationCancelled(err)) return
    if (disposed || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    showError(err as Error, t('applications.deleteError'))
  }
}

const uploadIcon = async (appId: number, file: File): Promise<void> => {
  const capturedGeneration = pageGeneration
  const capturedSession = authService.getSessionRevision()
  const capturedClientToken = authService.getClientCredentialForRevocation()
  try {
    await applicationApi.uploadApplicationImage(appId, file)
    if (disposed || capturedGeneration !== pageGeneration || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    showSuccess(t('applications.iconUploaded'))
    await reloadApplications()
  } catch (err) {
    if (disposed || capturedGeneration !== pageGeneration || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    showError(err as Error, t('applications.uploadIconError'))
  }
}

const deleteIcon = async (appId: number): Promise<void> => {
  const capturedGeneration = pageGeneration
  const capturedSession = authService.getSessionRevision()
  const capturedClientToken = authService.getClientCredentialForRevocation()
  try {
    await applicationApi.deleteApplicationImage(appId)
    if (disposed || capturedGeneration !== pageGeneration || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    showSuccess(t('applications.iconDeleted'))
    await reloadApplications()
  } catch (err) {
    if (disposed || capturedGeneration !== pageGeneration || capturedSession !== authService.getSessionRevision() || capturedClientToken !== authService.getClientCredentialForRevocation()) return
    showError(err as Error, t('applications.deleteIconError'))
  }
}

onMounted(() => {
  window.addEventListener('storage', onStorageChange)
  void loadApplications()
})

onBeforeUnmount(() => {
  disposed = true
  regeneratedToken.value = null
  tokenStates.clear()
  unsubscribeSessionChanges()
  window.removeEventListener('storage', onStorageChange)
  observer?.disconnect()
  observer = null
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

.applications-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: var(--space-4);
  align-items: stretch;
}


.sentinel-row {
  grid-column: 1 / -1;
  min-height: 1px;
}

.load-more-btn {
  grid-column: 1 / -1;
  justify-self: center;
}


.app-card {
  display: flex;
  flex-direction: column;
  transition: var(--transition-interactive);
}

.app-card:hover {
  box-shadow: var(--shadow-md);
}

.app-card-head {
  align-items: center;
  gap: var(--space-4);
}

.app-icon-container {
  flex-shrink: 0;
}

.app-card-text {
  flex: 1;
  cursor: pointer;
}

.app-description {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: var(--leading-normal);
}

.app-card-meta {
  flex: 1;
  padding: var(--space-4) var(--space-5);
  cursor: pointer;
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

.app-priority {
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


.app-actions {
  justify-content: stretch;
  gap: var(--space-2);
}

.app-actions :deep(.btn) {
  flex: 1;
  min-width: 0;
  padding: 0 var(--space-2);
}

.app-actions :deep(.btn span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .applications-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .meta-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<template>
  <div class="message-filters">
    <div class="filter-toolbar">
      <div class="filter-field">
        <label class="label" for="application-filter">{{ $t('common.applications') }}</label>
        <select
          id="application-filter"
          v-model="filters.applicationId"
          class="select"
          @change="emitFilterChange"
        >
          <option value="">{{ $t('common.allApplications') }}</option>
          <option v-for="app in applications" :key="app.id" :value="app.id">
            {{ app.name }}
          </option>
        </select>
      </div>

      <div class="filter-field">
        <label class="label" for="priority-filter">{{ $t('common.priority') }}</label>
        <select
          id="priority-filter"
          v-model="filters.priority"
          class="select"
          @change="emitFilterChange"
        >
          <option value="">{{ $t('common.allPriorities') }}</option>
          <option value="0">{{ $t('common.priorityLow') }}</option>
          <option value="1">{{ $t('common.priorityNormal') }}</option>
          <option value="2">{{ $t('common.priorityHigh') }}</option>
          <option value="3">{{ $t('common.priorityEmergency') }}</option>
        </select>
      </div>

      <div class="filter-field filter-field-search">
        <label class="label" for="search-filter">{{ $t('common.search') }}</label>
        <div class="search-input-container">
          <Search class="search-icon" :size="14" aria-hidden="true" />
          <input
            id="search-filter"
            v-model="filters.search"
            type="text"
            :placeholder="$t('messages.searchPlaceholder')"
            class="input search-input"
            @input="debounceSearch"
          />
          <button
            v-if="filters.search"
            type="button"
            class="clear-search-btn"
            :title="$t('messages.clearSearch')"
            :aria-label="$t('messages.clearSearch')"
            @click="clearSearch"
          >
            <X :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>


    <div v-if="hasActiveFilters" class="filter-foot">
      <span class="ds-eyebrow">{{ $t('messages.activeFilters') }}</span>
      <div class="filter-chips">
        <button
          v-if="filters.applicationId"
          type="button"
          class="badge badge-accent badge-mono filter-chip"
          :title="removeLabel(applicationLabel)"
          :aria-label="removeLabel(applicationLabel)"
          @click="clearApplication"
        >
          <span>{{ applicationLabel }}</span>
          <X :size="12" aria-hidden="true" />
        </button>
        <button
          v-if="filters.priority !== ''"
          type="button"
          class="badge badge-accent badge-mono filter-chip"
          :title="removeLabel(priorityLabel)"
          :aria-label="removeLabel(priorityLabel)"
          @click="clearPriority"
        >
          <span>{{ priorityLabel }}</span>
          <X :size="12" aria-hidden="true" />
        </button>
        <button
          v-if="filters.search"
          type="button"
          class="badge badge-accent badge-mono filter-chip"
          :title="removeLabel(filters.search)"
          :aria-label="removeLabel(filters.search)"
          @click="clearSearch"
        >
          <span>{{ filters.search }}</span>
          <X :size="12" aria-hidden="true" />
        </button>
      </div>
      <button type="button" class="btn btn-ghost btn-sm filter-reset" @click="resetFilters">
        {{ $t('messages.resetFilters') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getPriorityLabel, normalizePriorityFilter } from '@/utils/priority'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { Search, X } from '@lucide/vue'
import type { Application } from '@/types'

interface Filters {
  applicationId: string
  priority: string
  search: string
}

interface Emits {
  (e: 'change', filters: Filters): void
}

const props = defineProps<{
  applications: Application[]
}>()

const emit = defineEmits<Emits>()

const { t } = useI18n()

const filters = ref<Filters>({
  applicationId: '',
  priority: '',
  search: ''
})

let searchTimeout: ReturnType<typeof setTimeout> | null = null

const emitFilterChange = () => {
  emit('change', { ...filters.value })
}

const debounceSearch = () => {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }

  searchTimeout = setTimeout(() => {
    emitFilterChange()
  }, 300)
}

const clearSearch = () => {
  filters.value.search = ''
  emitFilterChange()
}

const clearApplication = () => {
  filters.value.applicationId = ''
  emitFilterChange()
}

const clearPriority = () => {
  filters.value.priority = ''
  emitFilterChange()
}

const resetFilters = () => {

  if (searchTimeout) {
    clearTimeout(searchTimeout)
    searchTimeout = null
  }
  filters.value = {
    applicationId: '',
    priority: '',
    search: ''
  }
  emitFilterChange()
}


defineExpose({ resetFilters })

const hasActiveFilters = computed(() =>
  Boolean(filters.value.applicationId || filters.value.priority !== '' || filters.value.search)
)

const applicationLabel = computed(() => {
  const app = props.applications.find(item => String(item.id) === String(filters.value.applicationId))
  return app?.name || filters.value.applicationId
})

const priorityLabel = computed(() => getPriorityLabel(Number(filters.value.priority), t))

const removeLabel = (label: string) => t('messages.removeFilterNamed', { label })


onMounted(() => {
  const urlParams = new URLSearchParams(window.location.search)

  if (urlParams.has('appId')) {
    filters.value.applicationId = urlParams.get('appId') || ''
  }

  if (urlParams.has('priority')) {
    filters.value.priority = normalizePriorityFilter(urlParams.get('priority'))
  }

  if (urlParams.has('search')) {
    filters.value.search = urlParams.get('search') || ''
  }


  emitFilterChange()
})

onUnmounted(() => {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
  }
})
</script>

<style scoped>

.message-filters {
  margin-bottom: var(--space-5);
  padding: var(--space-4) var(--space-5);
  border: 1px solid var(--line-1);
  border-radius: var(--radius-md);
  background-color: var(--paper-surface);
  box-shadow: var(--shadow-sm);
}

.filter-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-4);
}

.filter-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 180px;
  flex: 1 1 180px;
}

.filter-field-search {
  flex: 2 1 260px;
}

.search-input-container {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: var(--space-3);
  color: var(--ink-muted);
  pointer-events: none;
}

.search-input {
  padding-left: var(--space-8);
  padding-right: var(--space-8);
}

.clear-search-btn {
  position: absolute;
  right: var(--space-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--ink-3);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.clear-search-btn:hover {
  background-color: var(--paper-hover);
  color: var(--ink-1);
}


.filter-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px dashed var(--line-2);
}

.filter-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.filter-chip {
  gap: var(--space-1);
  padding: 2px var(--space-2);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.filter-chip:hover {
  background-color: var(--paper-hover);
  color: var(--ink-1);
}

.filter-reset {
  margin-left: auto;
}

@media (max-width: 768px) {
  .message-filters {
    padding: var(--space-4);
  }

  .filter-field,
  .filter-field-search {
    flex: 1 1 100%;
    min-width: 0;
  }

  .filter-reset {
    margin-left: 0;
  }
}
</style>

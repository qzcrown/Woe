<template>
  <Layout>
    <div class="settings-page">
      <UiPageHeader
        :eyebrow="$t('settings.eyebrow')"
        :title="$t('settings.title')"
        :subtitle="$t('settings.description')"
      />


      <UiTabs v-model="activeTab" class="settings-tabs" id-prefix="settings" :items="tabItems" />

      <div class="settings-content">
        <div
          v-if="activeTab === 'notifications'"
          id="settings-panel-notifications"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="settings-tab-notifications"
          tabindex="0"
        >
          <NotificationSettings />
        </div>

        <div
          v-if="activeTab === 'display'"
          id="settings-panel-display"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="settings-tab-display"
          tabindex="0"
        >

          <UiCard class="display-card" :title="$t('settings.display')" stripe="accent" ticket>
            <div class="setting-row">
              <div class="setting-info">
                <h3 class="setting-label">{{ $t('settings.renderMarkdown') }}</h3>
                <p class="setting-description">{{ $t('settings.renderMarkdownDesc') }}</p>
              </div>
              <div class="setting-control">
                <UiSwitch
                  :model-value="prefs.renderMarkdown"
                  :label="$t('settings.renderMarkdown')"
                  @update:model-value="prefs.setRenderMarkdown($event)"
                />
              </div>
            </div>
          </UiCard>
        </div>
      </div>
    </div>
  </Layout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Layout from '@/components/Layout.vue'
import NotificationSettings from '@/components/NotificationSettings.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiPageHeader from '@/components/ui/UiPageHeader.vue'
import UiSwitch from '@/components/ui/UiSwitch.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import type { UiTabItem } from '@/components/ui/types'
import { usePreferencesStore } from '@/stores/preferences'

const { t } = useI18n()

const activeTab = ref('notifications')
const prefs = usePreferencesStore()

const tabItems = computed<UiTabItem[]>(() => [
  { value: 'notifications', label: t('settings.notifications') },
  { value: 'display', label: t('settings.display') }
])
</script>

<style scoped>


.settings-tabs {
  margin-bottom: var(--space-6);
}

.settings-content {
  min-width: 0;
}

.tab-panel {
  width: 100%;
}


.setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.setting-info {
  flex: 1;
  min-width: 0;
}

.setting-label {
  margin: 0 0 var(--space-1);
  font-family: var(--font-display);
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--ink-1);
}

.setting-description {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--ink-3);
}

.setting-control {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  min-height: 24px;
}

@media (max-width: 768px) {
  .settings-tabs {
    flex-wrap: wrap;
  }

  .settings-tabs :deep(.tab) {
    flex: 1 1 auto;
    justify-content: center;
  }

  .setting-row {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .setting-control {
    align-self: flex-end;
  }
}
</style>

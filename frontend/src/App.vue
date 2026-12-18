<template>
  <div id="app">
    <router-view />

    <ConnectionStatus
      v-if="authStore.isAuthenticated"
      :connected="wsConnected"
      :connecting="wsConnecting"
      :last-connected="wsLastConnected"
      @reconnect="wsService.reconnect()"
    />
    <Notification />
    <ConfirmDialog
      :visible="confirmState.visible"
      :title="confirmState.options.title"
      :message="confirmState.options.message"
      :confirm-text="confirmState.options.confirmText"
      :cancel-text="confirmState.options.cancelText"
      :type="confirmState.options.type"
      :loading="confirmState.loading"
      :close-on-overlay-click="confirmState.options.closeOnOverlayClick"
      @confirm="handleConfirm"
      @cancel="handleCancel"
    />

    <ConfirmDialog
      mode="alert"
      :visible="alertState.visible"
      :title="alertState.options.title"
      :message="alertState.options.message"
      :confirm-text="alertState.options.confirmText"
      :type="alertState.options.type"
      :close-on-overlay-click="alertState.options.closeOnOverlayClick"
      @confirm="handleAlertConfirm"
    />
    <ElevateConfirmModal
      :visible="elevationModalOpen"
      :flow-id="elevationModalFlowId"
      :mode="elevationModalMode"
      :loading="elevationModalLoading"
      :error="elevationModalError"
      :message-key="elevationModalMessageKey"
      @confirm="handleElevateConfirm"
      @cancel="handleElevateCancel"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useMessagesStore } from '@/stores/messages'
import { useThemeStore } from '@/stores/theme'
import { browserNotificationService } from '@/services/browserNotification'
import { wsService, type WsConnectionState } from '@/services/websocket'
import Notification from '@/components/Notification.vue'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ElevateConfirmModal from '@/components/ElevateConfirmModal.vue'
import { useConfirmDialogProvider } from '@/composables/useConfirmDialog'
import { useAlertProvider } from '@/composables/useAlert'
import { useElevatedAction } from '@/composables/useElevatedAction'

const authStore = useAuthStore()
const messagesStore = useMessagesStore()
const themeStore = useThemeStore()


const wsConnected = ref(false)
const wsConnecting = ref(false)
const wsLastConnected = ref<string | undefined>(undefined)

const handleWsStateChange = (state: WsConnectionState) => {
  wsConnected.value = state === 'connected'
  wsConnecting.value = state === 'connecting'
  wsLastConnected.value = wsService.getLastConnected() ?? undefined
}

const { state: confirmState, handleConfirm, handleCancel } = useConfirmDialogProvider()
const { state: alertState, handleConfirm: handleAlertConfirm } = useAlertProvider()
const {
  isElevationModalOpen: elevationModalOpen,
  elevationModalFlowId,
  elevationModalMode,
  elevationModalLoading,
  elevationModalError,
  elevationModalMessageKey,
  handleElevationConfirm: handleElevateConfirm,
  handleElevationCancel: handleElevateCancel
} = useElevatedAction()

onMounted(async () => {

  themeStore.initTheme()


  wsService.onStateChange(handleWsStateChange)


  await authStore.checkAuth()


  if (browserNotificationService.isNotificationSupported()) {

    if (browserNotificationService.getPermission() === 'default') {


    }
  }


  if (authStore.isAuthenticated && authStore.token) {
    messagesStore.connectWebSocket(authStore.token)
  }
})

onUnmounted(() => {
  wsService.offStateChange(handleWsStateChange)


  messagesStore.disconnectWebSocket()


  browserNotificationService.destroy()
})
</script>

<style>






* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}




:root {
  --font-display: 'Poppins', 'Helvetica Neue', Arial, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif;
  --font-body: 'Lora', Georgia, 'Times New Roman', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif;
  --font-mono: ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, 'PingFang SC', 'Microsoft YaHei', monospace;
}


:root {
  color-scheme: light;


  --paper-canvas: #faf9f5;
  --paper-surface: #ffffff;
  --paper-sunken: #f1efe7;
  --paper-rail: #f4f2ea;
  --paper-hover: #e8e6dc;
  --paper-active: #dedbd0;


  --ink-1: #141413;
  --ink-2: #3f3d38;
  --ink-3: #6b6860;
  --ink-muted: #b0aea5;


  --line-1: #e2dfd4;
  --line-2: #cfcbbd;
  --line-3: #b0aea5;


  --accent: #d97757;
  --accent-strong: #b9522f;

  --accent-hover: #e28b6d;
  --accent-soft: rgba(217, 119, 87, 0.14);

  --on-accent: #141413;


  --tone-success: #5d7a48;
  --tone-success-bg: rgba(120, 140, 93, 0.16);
  --tone-success-text: #3f5530;
  --tone-warning: #a8762a;
  --tone-warning-bg: rgba(168, 118, 42, 0.14);
  --tone-warning-text: #7c5618;

  --tone-warning-strong: #7c5618;
  --tone-warning-strong-hover: #664512;
  --tone-danger: #b23c2e;
  --tone-danger-bg: rgba(178, 60, 46, 0.12);
  --tone-danger-text: #8f2d22;
  --tone-info: #4a7fb0;
  --tone-info-bg: rgba(106, 155, 204, 0.16);
  --tone-info-text: #2f5c86;
}


:root[data-theme="dark"] {
  color-scheme: dark;

  --paper-canvas: #141413;
  --paper-surface: #1c1b19;
  --paper-sunken: #100f0e;
  --paper-rail: #191816;
  --paper-hover: #262522;
  --paper-active: #32302c;

  --ink-1: #faf9f5;
  --ink-2: #d9d7cd;
  --ink-3: #b0aea5;
  --ink-muted: #8a877d;

  --line-1: #2e2c28;
  --line-2: #3d3b35;
  --line-3: #57544c;

  --accent: #d97757;
  --accent-strong: #e08a6b;
  --accent-hover: #e08a6b;
  --accent-soft: rgba(217, 119, 87, 0.18);

  --tone-success: #93a878;
  --tone-success-bg: rgba(147, 168, 120, 0.18);
  --tone-success-text: #b9cba2;
  --tone-warning: #d6a456;
  --tone-warning-bg: rgba(214, 164, 86, 0.18);
  --tone-warning-text: #e7c68d;

  --tone-warning-strong: #d6a456;
  --tone-warning-strong-hover: #e0b26a;
  --tone-danger: #e0705f;
  --tone-danger-bg: rgba(224, 112, 95, 0.18);
  --tone-danger-text: #f0a396;
  --tone-info: #8fb4d6;
  --tone-info-bg: rgba(143, 180, 214, 0.18);
  --tone-info-text: #b4cde6;
}


:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;


  --content-max: 1180px;

  --radius-xs: 3px;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-pill: 999px;

  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 32px;
  --text-4xl: 48px;

  --leading-tight: 1.15;
  --leading-snug: 1.3;
  --leading-normal: 1.5;
  --leading-relaxed: 1.65;

  --tracking-tight: -0.01em;
  --tracking-caps: 0.12em;

  --z-rail: 20;
  --z-sticky: 30;
  --z-dropdown: 40;
  --z-modal: 1000;
  --z-confirm: 2000;
  --z-toast: 3000;
}



:root {
  --color-bg-primary: var(--paper-surface);
  --color-bg-secondary: var(--paper-canvas);
  --color-bg-tertiary: var(--paper-sunken);
  --color-bg-hover: var(--paper-hover);
  --color-bg-active: var(--paper-active);

  --color-text-primary: var(--ink-1);
  --color-text-secondary: var(--ink-2);
  --color-text-tertiary: var(--ink-3);
  --color-text-muted: var(--ink-muted);
  --color-text-inverse: #ffffff;

  --color-border-primary: var(--line-1);
  --color-border-secondary: var(--line-2);
  --color-border-tertiary: var(--line-3);
  --color-border-focus: #b9522f;

  --color-primary: #b9522f;
  --color-primary-hover: #a04426;
  --color-primary-light: var(--accent-soft);

  --color-success: var(--tone-success);
  --color-success-hover: #4a6238;
  --color-success-bg: var(--tone-success-bg);
  --color-success-text: var(--tone-success-text);
  --color-error: var(--tone-danger);
  --color-error-hover: #8f2d22;
  --color-error-bg: var(--tone-danger-bg);
  --color-error-text: var(--tone-danger-text);
  --color-danger: var(--tone-danger);
  --color-warning: var(--tone-warning);
  --color-warning-hover: #7c5618;
  --color-warning-bg: var(--tone-warning-bg);
  --color-warning-text: var(--tone-warning-text);
  --color-info: var(--tone-info);
  --color-info-bg: var(--tone-info-bg);

  --color-elevated-glow: rgba(168, 118, 42, 0.32);

  --color-priority-low-bg: var(--tone-info-bg);
  --color-priority-low-text: var(--tone-info-text);
  --color-priority-normal-bg: var(--paper-sunken);
  --color-priority-normal-text: var(--ink-2);
  --color-priority-high-bg: var(--tone-warning-bg);
  --color-priority-high-text: var(--tone-warning-text);
  --color-priority-emergency-bg: var(--tone-danger-bg);
  --color-priority-emergency-text: var(--tone-danger-text);

  --shadow-sm: 0 1px 2px rgba(20, 20, 19, 0.06);
  --shadow-md: 0 6px 20px -6px rgba(20, 20, 19, 0.14);
  --shadow-lg: 0 24px 60px -20px rgba(20, 20, 19, 0.28);

  --color-overlay: rgba(20, 20, 19, 0.65);

  --on-overlay: #ffffff;


  --theme-transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;

  --transition-interactive: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}


:root[data-theme="dark"] {
  --color-text-inverse: #141413;
  --color-border-focus: #e08a6b;

  --color-primary: #d97757;
  --color-primary-hover: #e89073;

  --color-success-hover: #a8bb8f;
  --color-error-hover: #ea8575;
  --color-warning-hover: #e0b26a;
  --color-elevated-glow: rgba(214, 164, 86, 0.28);

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-md: 0 6px 20px -6px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 24px 60px -20px rgba(0, 0, 0, 0.6);

  --color-overlay: rgba(8, 8, 7, 0.72);
}

body {
  font-family: var(--font-body);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  background-color: var(--paper-canvas);
  color: var(--ink-1);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  min-height: 100vh;
}




.theme-transitioning,
.theme-transitioning *,
.theme-transitioning *::before,
.theme-transitioning *::after {
  transition: var(--theme-transition) !important;
}
</style>

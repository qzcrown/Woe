<template>
  <div class="layout">

    <div v-if="isElevated" class="elevation-ring" aria-hidden="true"></div>

    <div class="sr-only" role="status" aria-live="polite">{{ elevationAnnouncement }}</div>


    <header class="topbar">
      <div class="brand">
        <span class="monogram" aria-hidden="true">W</span>
        <span class="wordmark">Woe</span>
      </div>
      <div class="topbar-actions">
        <button type="button" class="theme-btn" :title="themeModeLabel" @click="toggleTheme">
          <Sun v-if="themeMode === 'light'" :size="18" aria-hidden="true" />
          <Moon v-else-if="themeMode === 'dark'" :size="18" aria-hidden="true" />
          <Monitor v-else :size="18" aria-hidden="true" />
        </button>

        <button
          ref="hamburgerBtn"
          type="button"
          class="hamburger-btn"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-menu"
          :aria-label="mobileMenuOpen ? $t('common.closeMenu') : $t('common.openMenu')"
          @click="toggleMobileMenu"
          @keydown.escape.prevent="closeMobileMenu(true)"
        >
          <X v-if="mobileMenuOpen" :size="20" aria-hidden="true" />
          <Menu v-else :size="20" aria-hidden="true" />
        </button>
      </div>
    </header>

    <div class="shell">

      <nav
        id="mobile-menu"
        ref="mobileMenuEl"
        class="nav-menu"
        :class="{ open: mobileMenuOpen }"
        @keydown.escape.prevent="closeMobileMenu(true)"
      >
        <div class="rail-brand">
          <span class="monogram" aria-hidden="true">W</span>
          <span class="rail-brand-text">
            <span class="wordmark">Woe</span>
            <span class="rail-caption">{{ $t('layout.brandCaption') }}</span>
          </span>
        </div>

        <div class="nav-group">
          <p class="nav-caption">{{ $t('layout.navWorkspace') }}</p>
          <router-link to="/" class="nav-item" active-class="active" @click="mobileMenuOpen = false">
            <LayoutDashboard :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.dashboard') }}</span>
          </router-link>
          <router-link to="/messages" class="nav-item" active-class="active" @click="mobileMenuOpen = false">
            <Inbox :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.messages') }}</span>
          </router-link>
          <router-link to="/applications" class="nav-item" active-class="active" @click="mobileMenuOpen = false">
            <AppWindow :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.applications') }}</span>
          </router-link>
          <router-link to="/clients" class="nav-item" active-class="active" @click="mobileMenuOpen = false">
            <Smartphone :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.clients') }}</span>
          </router-link>
        </div>

        <div class="nav-group">
          <p class="nav-caption">{{ $t('layout.navSystem') }}</p>
          <router-link to="/plugins" class="nav-item" active-class="active" @click="mobileMenuOpen = false">
            <Puzzle :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.plugins') }}</span>
          </router-link>
          <router-link to="/users" class="nav-item" active-class="active" v-if="authStore.user?.admin" @click="mobileMenuOpen = false">
            <Users :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.users') }}</span>
          </router-link>
          <router-link to="/settings" class="nav-item" active-class="active" @click="mobileMenuOpen = false">
            <Settings :size="18" aria-hidden="true" />
            <span class="nav-label">{{ $t('common.settings') }}</span>
          </router-link>
        </div>


        <div class="mobile-extra">
          <button
            type="button"
            class="lang-btn"
            :title="$t('common.switchLanguage')"
            @click="toggleLanguage"
          >
            {{ currentLocale === 'zh-CN' ? 'EN' : '中文' }}
          </button>
          <button v-if="authStore.user" type="button" class="mobile-profile" @click="showProfileModal = true">

            <UserAvatar :user="authStore.user" size="small" />
            <span>{{ authStore.user?.nickname || authStore.user?.name }}</span>
          </button>
          <button type="button" class="logout-btn" @click="logout">
            <LogOut :size="16" aria-hidden="true" />
            <span>{{ $t('common.logout') }}</span>
          </button>
        </div>


        <div class="rail-footer">
          <button v-if="authStore.user" type="button" class="user-chip" @click="showProfileModal = true">
            <UserAvatar :user="authStore.user" size="small" />
            <span class="user-chip-text">
              <span class="user-chip-name">{{ authStore.user?.nickname || authStore.user?.name }}</span>
              <span class="user-chip-role">{{ authStore.user?.admin ? $t('users.administrator') : $t('users.user') }}</span>
            </span>
          </button>
          <div class="rail-tools">
            <button type="button" class="theme-btn" :title="themeModeLabel" @click="toggleTheme">
              <Sun v-if="themeMode === 'light'" :size="18" aria-hidden="true" />
              <Moon v-else-if="themeMode === 'dark'" :size="18" aria-hidden="true" />
              <Monitor v-else :size="18" aria-hidden="true" />
            </button>

            <button
              type="button"
              class="lang-btn"
              :title="$t('common.switchLanguage')"
              @click="toggleLanguage"
            >
              {{ currentLocale === 'zh-CN' ? 'EN' : '中文' }}
            </button>
            <button type="button" class="logout-btn" @click="logout">
              <LogOut :size="16" aria-hidden="true" />
              <span>{{ $t('common.logout') }}</span>
            </button>
          </div>
        </div>
      </nav>

      <main class="main-content">
        <div class="main-inner">
          <slot />
        </div>
      </main>
    </div>

    <EditProfileModal
      v-if="showProfileModal && authStore.user"
      :user="authStore.user"
      @close="showProfileModal = false"
      @updated="handleProfileUpdated"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useElevationIndicator } from '@/composables/useElevationIndicator'
import {
  AppWindow,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Puzzle,
  Settings,
  Smartphone,
  Sun,
  Users,
  X
} from '@lucide/vue'
import UserAvatar from './UserAvatar.vue'
import EditProfileModal from './EditProfileModal.vue'

const authStore = useAuthStore()
const themeStore = useThemeStore()
const router = useRouter()
const route = useRoute()
const { locale, t } = useI18n()

const showProfileModal = ref(false)



const mobileMenuOpen = ref(false)
const hamburgerBtn = ref<HTMLButtonElement | null>(null)
const mobileMenuEl = ref<HTMLElement | null>(null)
watch(() => route.fullPath, () => {
  mobileMenuOpen.value = false
})

const openMobileMenu = () => {
  mobileMenuOpen.value = true
  nextTick(() => {
    mobileMenuEl.value?.querySelector<HTMLAnchorElement>('a.nav-item')?.focus()
  })
}

const closeMobileMenu = (returnFocus = false) => {
  mobileMenuOpen.value = false
  if (returnFocus) {
    nextTick(() => hamburgerBtn.value?.focus())
  }
}

const toggleMobileMenu = () => {
  if (mobileMenuOpen.value) {
    closeMobileMenu(true)
  } else {
    openMobileMenu()
  }
}


const { isElevated } = useElevationIndicator()
const elevationAnnouncement = ref('')
watch(isElevated, (active) => {
  elevationAnnouncement.value = active ? t('elevate.ringActivated') : t('elevate.ringEnded')
})

const currentLocale = computed(() => locale.value)


const themeMode = computed(() => themeStore.mode)
const themeModeLabel = computed(() => {
  if (themeMode.value === 'light') return t('common.themeLight')
  if (themeMode.value === 'dark') return t('common.themeDark')
  return t('common.themeAuto')
})

const logout = () => {

  void authStore.logout().then((result) => {
    if (result === 'not-confirmed') {


      console.warn('Logout: server revocation not confirmed; the credential may still be valid')
    } else if (result === 'already-unusable') {

      console.info('Logout: credential already rejected by server (revocation outcome unconfirmed)')
    }
  })
  router.push('/login')
}


const toggleLanguage = () => {
  const newLocale = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
  locale.value = newLocale
  localStorage.setItem('locale', newLocale)
}


const toggleTheme = () => {
  themeStore.toggleTheme()
}

const handleProfileUpdated = (user: any) => {
  authStore.user = user
}
</script>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}


.elevation-ring {
  position: fixed;
  inset: 0;
  z-index: 999;
  pointer-events: none;
  border: 2px solid var(--tone-warning);
  box-shadow:
    inset 0 0 12px var(--color-elevated-glow),
    0 0 12px var(--color-elevated-glow);
  animation: elevation-ring-pulse 2.4s ease-in-out infinite;
}

@keyframes elevation-ring-pulse {
  0%,
  100% {
    opacity: 0.7;
  }

  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .elevation-ring {
    animation: none;
  }
}




.brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.monogram {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  background-color: var(--accent);
  color: var(--on-accent);
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 700;
  line-height: 1;
}

.wordmark {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: 600;
  letter-spacing: var(--tracking-tight);
  color: var(--ink-1);
}


.topbar {
  display: none;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.hamburger-btn {
  display: none;
}


.shell {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}


.nav-menu {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: var(--z-rail);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 264px;
  padding: var(--space-5) var(--space-4);
  overflow-y: auto;
  background-color: var(--paper-rail);
  border-right: 1px solid var(--line-1);
}

.rail-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-1) var(--space-2);
}

.rail-brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.rail-caption {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}


.nav-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-caption {
  margin: 0 0 var(--space-2);
  padding: 0 var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--ink-2);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  transition: var(--transition-interactive);
}

.nav-item:hover {
  background-color: var(--paper-hover);
  color: var(--ink-1);
}

.nav-item.active {
  background-color: var(--paper-surface);
  color: var(--ink-1);
}


.nav-item.active::before {
  content: '';
  position: absolute;
  top: 6px;
  bottom: 6px;
  left: 0;
  width: 3px;
  border-radius: var(--radius-pill);
  background-color: var(--accent);
}

.nav-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}


.rail-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: auto;
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line-2);
}

.user-chip {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--ink-1);
  text-align: left;
  cursor: pointer;
  transition: var(--transition-interactive);
}

.user-chip:hover {
  background-color: var(--paper-hover);
  border-color: var(--line-1);
}

.user-chip-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.user-chip-name {
  overflow: hidden;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-1);
}

.user-chip-role {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: var(--tracking-caps);
  text-transform: uppercase;
  color: var(--ink-3);
}

.rail-tools {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}


.theme-btn,
.lang-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding: 0 var(--space-2);
  border: 1px solid var(--line-2);
  border-radius: var(--radius-sm);
  background-color: var(--paper-surface);
  color: var(--ink-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.theme-btn:hover,
.lang-btn:hover {
  background-color: var(--paper-hover);
  border-color: var(--line-3);
  color: var(--ink-1);
}

.logout-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 34px;
  padding: 0 var(--space-3);
  border: 1px solid var(--line-2);
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--tone-danger-text);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: var(--transition-interactive);
}

.logout-btn:hover {
  background-color: var(--tone-danger-bg);
  border-color: var(--tone-danger);
}


.mobile-extra {
  display: none;
}


.main-content {
  flex: 1;
  min-width: 0;
  margin-left: 264px;
  padding: var(--space-8) var(--space-8) var(--space-12);
}

.main-inner {
  max-width: var(--content-max);
  margin: 0 auto;
}


@media (max-width: 1023px) {
  .topbar {
    position: sticky;
    top: 0;
    z-index: var(--z-rail);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background-color: var(--paper-rail);
    border-bottom: 1px solid var(--line-1);
  }

  .hamburger-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 34px;
    height: 34px;
    padding: 0;
    border: 1px solid var(--line-2);
    border-radius: var(--radius-sm);
    background-color: var(--paper-surface);
    color: var(--ink-2);
    cursor: pointer;
    transition: var(--transition-interactive);
  }

  .hamburger-btn:hover {
    background-color: var(--paper-hover);
    border-color: var(--line-3);
    color: var(--ink-1);
  }


  .nav-menu {
    position: static;
    z-index: auto;
    width: 100%;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4) var(--space-4);
    overflow-y: visible;
    border-right: 0;
    border-bottom: 1px solid var(--line-1);
  }

  .nav-menu:not(.open) {
    display: none;
  }

  .rail-brand,
  .rail-footer {
    display: none;
  }


  .nav-item {
    padding: var(--space-3);
  }

  .mobile-extra {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin-top: var(--space-2);
    padding-top: var(--space-3);
    border-top: 1px dashed var(--line-2);
  }

  .mobile-profile {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: transparent;
    color: var(--ink-1);
    font-family: var(--font-display);
    font-size: var(--text-sm);
    text-align: left;
    cursor: pointer;
    transition: var(--transition-interactive);
  }

  .mobile-profile:hover {
    background-color: var(--paper-hover);
  }

  .mobile-extra .lang-btn,
  .mobile-extra .logout-btn {
    width: 100%;
  }

  .main-content {
    margin-left: 0;
    padding: var(--space-5) var(--space-4) var(--space-10);
  }
}
</style>

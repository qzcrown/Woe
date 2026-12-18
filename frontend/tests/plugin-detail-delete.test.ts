import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { defineComponent, h } from 'vue'

const mocks = vi.hoisted(() => ({
  getPlugins: vi.fn(),
  getConfig: vi.fn(),
  getLogs: vi.fn(),
  getDisplay: vi.fn(),
  getAvailablePlugins: vi.fn(),
  deletePlugin: vi.fn(),
}))

vi.mock('@/services/api', () => ({
  pluginApi: {
    getPlugins: mocks.getPlugins,
    getConfig: mocks.getConfig,
    updateConfig: vi.fn(),
    enable: vi.fn(),
    disable: vi.fn(),
    getDisplay: mocks.getDisplay,
    getLogs: mocks.getLogs,
    getAvailablePlugins: mocks.getAvailablePlugins,
    deletePlugin: mocks.deletePlugin,
  },
  userApi: {},
  authApi: { login: vi.fn(), getCurrentUser: vi.fn(), logout: vi.fn() },
  clientApi: { createClient: vi.fn(), elevateClient: vi.fn() },
}))
vi.mock('@/services/websocket', () => ({
  wsService: { connect: vi.fn(), disconnect: vi.fn() },
}))
vi.mock('@/services/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/auth')>()
  return {
    ...actual,
    withElevationRetry: async <T>(fn: () => Promise<T>) => fn(),
  }
})

import PluginDetail from '@/views/PluginDetail.vue'
import i18n from '@/locales'
import { useAuthStore } from '@/stores/auth'
import {
  useConfirmDialogProvider,
  type ConfirmDialogContext
} from '@/composables/useConfirmDialog'
import type { Plugin, User } from '@/types'

const fixturePlugin: Plugin = {
  id: 5,
  name: 'Doomed Instance',
  token: 'P-doomed',
  enabled: true,
  modulePath: 'builtin/webhooker',
  icon: undefined,
  capabilities: [],
  author: '',
  license: '',
  website: '',
  configExample: '',
  availability: 'available',
}

const adminUser = { id: 1, name: 'crown', admin: true } as unknown as User


async function mountDetail() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().user = adminUser
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/plugin/:id', component: PluginDetail },
      { path: '/plugins', component: defineComponent({ render: () => h('div') }) },
    ],
  })
  router.push('/plugin/5')
  await router.isReady()
  mocks.getPlugins.mockResolvedValue({ data: [fixturePlugin] })
  mocks.getConfig.mockResolvedValue({ data: 'authToken: "***"\n' })
  mocks.getLogs.mockResolvedValue({ data: [] })
  mocks.getAvailablePlugins.mockResolvedValue({ data: [] })

  let dialog: ConfirmDialogContext | null = null
  const Host = defineComponent({
    setup() {
      const provider = useConfirmDialogProvider()
      dialog = provider as unknown as ConfirmDialogContext
      return () => h(PluginDetail)
    },
  })
  const wrapper = mount(Host, {
    global: {
      plugins: [pinia, router, i18n],
      stubs: {
        Layout: { template: '<div><slot /></div>' },
        PluginIcon: { template: '<div class="plugin-icon-stub" />' },
        PluginConfigEditor: { template: '<div class="config-editor-stub" />' },
      },
    },
  })
  await flushPromises()
  return { wrapper, router, dialog: dialog! }
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  i18n.global.locale.value = 'en-US'
})

describe('PluginDetail：删除实例（管理员专属，统一确认框）', () => {
  it('确认后调用 deletePlugin（传入锁定 id）并回到列表页', async () => {
    mocks.deletePlugin.mockResolvedValue({})
    const { wrapper, router, dialog } = await mountDetail()


    const deleteBtn = wrapper.find('button.delete-btn')
    expect(deleteBtn.exists()).toBe(true)
    await deleteBtn.trigger('click')
    await flushPromises()


    expect(dialog.state.value.visible).toBe(true)
    expect(dialog.state.value.options.type).toBe('danger')
    expect(dialog.state.value.options.message).toContain('Doomed Instance')
    expect(mocks.deletePlugin).not.toHaveBeenCalled()

    dialog.handleConfirm()
    await flushPromises()

    expect(mocks.deletePlugin).toHaveBeenCalledTimes(1)

    expect(mocks.deletePlugin.mock.calls[0][0]).toBe(5)
    expect(router.currentRoute.value.path).toBe('/plugins')
  })

  it('取消后不发起删除请求', async () => {
    const { wrapper, dialog } = await mountDetail()

    await wrapper.find('button.delete-btn').trigger('click')
    await flushPromises()
    expect(dialog.state.value.visible).toBe(true)

    dialog.handleCancel()
    await flushPromises()

    expect(dialog.state.value.visible).toBe(false)
    expect(mocks.deletePlugin).not.toHaveBeenCalled()
  })

  it('确认停留期间切到其他插件路由：归属失效，不得误删新路由实例', async () => {
    mocks.deletePlugin.mockResolvedValue({})
    const { wrapper, router, dialog } = await mountDetail()

    await wrapper.find('button.delete-btn').trigger('click')
    await flushPromises()
    expect(dialog.state.value.visible).toBe(true)


    mocks.getPlugins.mockResolvedValue({
      data: [fixturePlugin, { ...fixturePlugin, id: 6, name: 'Innocent Instance' }],
    })
    await router.push('/plugin/6')
    await flushPromises()


    dialog.handleConfirm()
    await flushPromises()


    expect(mocks.deletePlugin).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/plugin/6')
  })

  it('非管理员看不到删除入口', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useAuthStore().user = { id: 2, name: 'alice', admin: false } as unknown as User
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/plugin/:id', component: PluginDetail }],
    })
    router.push('/plugin/5')
    await router.isReady()
    mocks.getPlugins.mockResolvedValue({ data: [fixturePlugin] })
    mocks.getConfig.mockResolvedValue({ data: 'authToken: "***"\n' })
    mocks.getLogs.mockResolvedValue({ data: [] })
    mocks.getAvailablePlugins.mockResolvedValue({ data: [] })

    const Host = defineComponent({
      setup() {
        useConfirmDialogProvider()
        return () => h(PluginDetail)
      },
    })
    const wrapper = mount(Host, {
      global: {
        plugins: [pinia, router, i18n],
        stubs: {
          Layout: { template: '<div><slot /></div>' },
          PluginIcon: { template: '<div class="plugin-icon-stub" />' },
          PluginConfigEditor: { template: '<div class="config-editor-stub" />' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.find('button.delete-btn').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Delete Instance')
  })
})

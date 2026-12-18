import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref, computed } from 'vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSwitch from '@/components/ui/UiSwitch.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import { UI_FIELD_KEY } from '@/components/ui/fieldContext'
import type { UiTabItem } from '@/components/ui/types'
import i18n from '@/locales'

beforeEach(() => {
  i18n.global.locale.value = 'en-US'
})

describe('UiInput', () => {
  it('v-model 双向绑定', async () => {
    const wrapper = mount(UiInput, { global: { plugins: [i18n] } })
    const input = wrapper.find('input')

    await input.setValue('hello')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['hello'])

    await wrapper.setProps({ modelValue: 'world' })
    expect((input.element as HTMLInputElement).value).toBe('world')
  })

  it('无 UiField 时独立可用，invalid 时带 is-invalid 与 aria-invalid', () => {
    const wrapper = mount(UiInput, {
      props: { modelValue: '', invalid: true },
      global: { plugins: [i18n] },
    })
    expect(wrapper.find('input').classes()).toContain('is-invalid')
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true')
  })

  it('在 UiField 上下文中自动接 id / describedby / invalid', () => {

    const fieldContext = {
      inputId: 'field-input-1',
      labelId: 'field-label-1',
      describedBy: computed(() => 'field-hint-1'),
      invalid: ref(true),
    }
    const wrapper = mount(UiInput, {
      global: {
        plugins: [i18n],
        provide: { [UI_FIELD_KEY as symbol]: fieldContext },
      },
    })
    const input = wrapper.find('input')
    expect(input.attributes('id')).toBe('field-input-1')
    expect(input.attributes('aria-describedby')).toBe('field-hint-1')
    expect(input.attributes('aria-invalid')).toBe('true')
  })
})

describe('UiSwitch', () => {
  it('点击切换并同步 aria-checked', async () => {
    const wrapper = mount(UiSwitch, {
      props: { modelValue: false, label: 'Render markdown' },
      global: { plugins: [i18n] },
    })
    const btn = wrapper.find('button')
    expect(btn.attributes('role')).toBe('switch')
    expect(btn.attributes('aria-checked')).toBe('false')

    await btn.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('disabled 时不切换', async () => {
    const wrapper = mount(UiSwitch, {
      props: { modelValue: false, disabled: true },
      global: { plugins: [i18n] },
    })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('label 走 aria-label，无 label 时回落 field labelId', () => {
    const fieldContext = {
      inputId: 'sw-in',
      labelId: 'sw-label',
      describedBy: computed(() => undefined),
      invalid: ref(false),
    }
    const bare = mount(UiSwitch, {
      props: { modelValue: false, label: 'Enable' },
      global: { plugins: [i18n] },
    })
    expect(bare.find('button').attributes('aria-label')).toBe('Enable')
    expect(bare.find('button').attributes('aria-labelledby')).toBeUndefined()

    const withField = mount(UiSwitch, {
      props: { modelValue: false },
      global: {
        plugins: [i18n],
        provide: { [UI_FIELD_KEY as symbol]: fieldContext },
      },
    })
    expect(withField.find('button').attributes('aria-labelledby')).toBe('sw-label')
  })
})

describe('UiTabs', () => {
  const items: UiTabItem[] = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ]

  const mountTabs = (modelValue = 'a') =>
    mount(UiTabs, { props: { items, modelValue, idPrefix: 'demo' }, global: { plugins: [i18n] } })

  it('渲染 tab 列表并同步 aria 语义与 id/aria-controls', () => {
    const wrapper = mountTabs()
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs).toHaveLength(3)
    expect(tabs[0].attributes('aria-selected')).toBe('true')
    expect(tabs[1].attributes('aria-selected')).toBe('false')
    expect(tabs[1].attributes('id')).toBe('demo-tab-b')
    expect(tabs[1].attributes('aria-controls')).toBe('demo-panel-b')

    expect(tabs[0].attributes('tabindex')).toBe('0')
    expect(tabs[1].attributes('tabindex')).toBe('-1')
  })

  it('点击与方向键都更新 model（精确事件序列，防假绿）', async () => {
    const wrapper = mountTabs('a')
    const tabs = wrapper.findAll('[role="tab"]')


    await tabs[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']])


    await tabs[0].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']])


    await tabs[1].trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['a']])
    await tabs[0].trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['a'], ['c']])


    await tabs[2].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['a'], ['c'], ['a']])


    await tabs[0].trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['a'], ['c'], ['a']])
    await tabs[1].trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['a'], ['c'], ['a'], ['c']])
  })
})

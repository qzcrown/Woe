import type { ComputedRef, InjectionKey } from 'vue'





export interface UiFieldContext {
  inputId: string
  labelId: string
  describedBy: ComputedRef<string | undefined>
  invalid: ComputedRef<boolean>
}

export const UI_FIELD_KEY: InjectionKey<UiFieldContext> = Symbol('UiField')

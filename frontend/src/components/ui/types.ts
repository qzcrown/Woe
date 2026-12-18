

export type UiTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

export type UiButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'

export type UiButtonSize = 'sm' | 'md' | 'lg'

export type UiControlSize = 'sm' | 'md' | 'lg'

export type UiCardStripe = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export interface UiTabItem {
  value: string
  label: string
  badge?: string | number
}

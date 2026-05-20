import type { ClipboardSnapshot } from '../../../types'

export type ClipboardView = 'raw' | 'hex' | 'preview'

export type ClipboardSelection = {
  pasteboardIndex: number
  itemIndex: number
  typeIndex: number
}

export type TypeEditingState = ClipboardSelection & {
  value: string
}

export type UploadTarget = ClipboardSelection

export type ClipboardDraft = ClipboardSnapshot


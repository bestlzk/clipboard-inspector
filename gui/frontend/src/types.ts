export type SystemType = 'macos' | 'windows'
export type PasteboardName = 'general' | 'drag' | 'find' | 'font' | 'ruler'
export type ClipboardTypeCategory = 'text' | 'image'

export type ClipboardTypeSnapshot = {
  type: string
  category: ClipboardTypeCategory
  data: string
  size?: number
}

export type ClipboardItemSnapshot = {
  types: ClipboardTypeSnapshot[]
}

export type PasteboardSnapshot = {
  name: PasteboardName
  items: ClipboardItemSnapshot[]
}

export type ClipboardSnapshot = {
  system: SystemType
  pasteboards: PasteboardSnapshot[]
}

export type ClipboardWriteType = {
  type: string
  data: string
}

export type ClipboardWriteItem = {
  types: ClipboardWriteType[]
}

export type ClipboardWriteRequest = {
  pasteboard: PasteboardName
  items: ClipboardWriteItem[]
}

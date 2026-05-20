import type { ClipboardTypeSnapshot } from '../../../types'
import { estimateBytesFromBase64 } from '../../../lib/base64'

export function classifyClipboardType(type: string): ClipboardTypeSnapshot['category'] {
  if (type === 'public.html') return 'text'
  if (type === 'public.utf8-plain-text' || type === 'public.plain-text' || type === 'public.text' || type === 'public.rtf')
    return 'text'
  if (type === 'public.png' || type === 'public.jpeg' || type === 'public.tiff' || type === 'public.image') return 'image'
  return 'text'
}

export function getTypeSizeBytes(type: ClipboardTypeSnapshot): number | undefined {
  if (typeof type.size === 'number' && type.size >= 0) return type.size
  return estimateBytesFromBase64(type.data)
}


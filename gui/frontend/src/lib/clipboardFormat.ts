const bytesPerMb = 1_048_576

export function formatPasteboardName(name: string): string {
  if (!name) return name
  return name[0].toUpperCase() + name.slice(1)
}

export function formatSize(bytes: number | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '-'
  if (bytes >= bytesPerMb) {
    const v = bytes / bytesPerMb
    return `${v >= 10 ? v.toFixed(1) : v.toFixed(2)} MB`
  }
  const kb = bytes / 1024
  return `${kb >= 10 ? kb.toFixed(0) : kb.toFixed(1)} KB`
}

export function extensionForType(t: string): string {
  if (t === 'public.png') return 'png'
  if (t === 'public.jpeg') return 'jpg'
  if (t === 'public.tiff') return 'tiff'
  if (t === 'public.html') return 'html'
  if (t === 'public.rtf') return 'rtf'
  if (t === 'public.utf8-plain-text' || t === 'public.plain-text' || t === 'public.text') return 'txt'
  return 'bin'
}

import { bytesToBase64 } from './base64'
import { saveBytes } from './api'

function hasWailsRuntime(): boolean {
  const g = globalThis as unknown as { go?: { main?: { App?: unknown } } }
  return Boolean(g.go?.main?.App)
}

export async function downloadBytes(filename: string, bytes: Uint8Array): Promise<void> {
  if (hasWailsRuntime()) {
    const dataBase64 = bytesToBase64(bytes)
    await saveBytes({ defaultFilename: filename, dataBase64 })
    return
  }

  const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

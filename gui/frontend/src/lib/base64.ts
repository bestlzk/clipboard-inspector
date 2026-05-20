export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

export function base64ToBytes(data: string): Uint8Array {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function utf8ToBase64(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text))
}

export function tryBase64ToUtf8Lossy(data: string): string {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(base64ToBytes(data))
  } catch {
    return ''
  }
}

export function estimateBytesFromBase64(data: string): number | undefined {
  const clean = data.replace(/\s+/g, '')
  if (!clean) return 0
  if (clean.length % 4 === 1) return undefined
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding)
}

export function tryBase64ToUtf8LossyLimit(data: string, maxBytes: number): string {
  try {
    const clean = data.replace(/\s+/g, '')
    const maxChars = Math.ceil(maxBytes / 3) * 4
    const prefix = clean.length > maxChars ? clean.slice(0, maxChars) : clean
    return new TextDecoder('utf-8', { fatal: false }).decode(base64ToBytes(prefix))
  } catch {
    return ''
  }
}

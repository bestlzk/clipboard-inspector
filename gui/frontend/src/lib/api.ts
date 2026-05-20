import type { ClipboardSnapshot, ClipboardWriteRequest } from '../types'

type WailsApp = {
  ReadClipboard: (pasteboard: string) => Promise<ClipboardSnapshot>
  WriteClipboard: (req: ClipboardWriteRequest) => Promise<void>
  SaveBytes: (defaultFilename: string, dataBase64: string) => Promise<string>
}

function getWailsApp(): WailsApp | null {
  const g = globalThis as unknown as {
    go?: { main?: { App?: WailsApp } }
  }
  return g.go?.main?.App ?? null
}

export async function readClipboard(params: { pasteboard: string }): Promise<ClipboardSnapshot> {
  const app = getWailsApp()
  if (!app) {
    throw new Error('Wails runtime is not available')
  }
  return app.ReadClipboard(params.pasteboard)
}

export async function writeClipboard(req: ClipboardWriteRequest): Promise<void> {
  const app = getWailsApp()
  if (!app) {
    throw new Error('Wails runtime is not available')
  }
  await app.WriteClipboard(req)
}

export async function saveBytes(params: { defaultFilename: string; dataBase64: string }): Promise<string> {
  const app = getWailsApp()
  if (!app) {
    throw new Error('Wails runtime is not available')
  }
  return app.SaveBytes(params.defaultFilename, params.dataBase64)
}

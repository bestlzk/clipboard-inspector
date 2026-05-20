import { base64ToBytes } from './base64'

type JQueryLike = {
  length: number
  [index: number]: Element
}

function elementsToHtml(elements: unknown): string {
  const root = document.createElement('div')
  const arr = elements as unknown as ArrayLike<JQueryLike>
  for (let i = 0; i < arr.length; i++) {
    const jq = arr[i]
    if (!jq) continue
    for (let j = 0; j < jq.length; j++) {
      const el = jq[j]
      if (el) root.appendChild(el)
    }
  }
  return root.innerHTML
}

export async function rtfBase64ToHtmlDocument(base64: string): Promise<string> {
  const bytes = base64ToBytes(base64)
  const blob = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(blob).set(bytes)
  const mod = await import('rtf.js')
  mod.RTFJS.loggingEnabled(false)
  if (mod.WMFJS?.loggingEnabled) mod.WMFJS.loggingEnabled(false)
  if (mod.EMFJS?.loggingEnabled) mod.EMFJS.loggingEnabled(false)
  const doc = new mod.RTFJS.Document(blob, {})
  const htmlElements = await doc.render()
  const bodyHtml = elementsToHtml(htmlElements)
  return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><style>html,body{height:100%;margin:0;}body{box-sizing:border-box;padding:12px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#fff;color:#0f172a;}img{max-width:100%;height:auto;}table{max-width:100%;}</style></head><body>${bodyHtml}</body></html>`
}

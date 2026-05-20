import HexEditor from 'react-hex-editor'
import type { ClipboardTypeSnapshot } from '../../../types'
import { Badge } from '../../shared/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../shared/ui/tabs'
import { Textarea } from '../../shared/ui/textarea'
import { formatSize } from '../../../lib/clipboardFormat'
import { tryBase64ToUtf8Lossy } from '../../../lib/base64'
import type { ClipboardView } from '../model'

export function ClipboardDetail({
  selectedType,
  view,
  onViewChange,
  rawText,
  isTextareaDisplayLimited,
  onUpdateSelectedText,
  hexError,
  hexNonce,
  hexData,
  onSetHexByte,
  rtfHtmlDoc,
  rtfRendering,
  rtfRenderError,
}: {
  selectedType: ClipboardTypeSnapshot | null
  view: ClipboardView
  onViewChange: (v: ClipboardView) => void
  rawText: string
  isTextareaDisplayLimited: boolean
  onUpdateSelectedText: (nextText: string) => void
  hexError: string
  hexNonce: number
  hexData: Uint8Array
  onSetHexByte: (offset: number, value: number) => void
  rtfHtmlDoc: string
  rtfRendering: boolean
  rtfRenderError: string
}) {
  return (
    <section className="flex min-w-0 flex-[3] flex-col rounded-lg border bg-card">
      <Tabs value={view} onValueChange={(v: string) => onViewChange(v as ClipboardView)} className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 truncate font-mono text-sm text-foreground">{selectedType ? selectedType.type : 'Select a type'}</div>
            {selectedType && isTextareaDisplayLimited && selectedType.category === 'text' ? (
              <Badge variant="secondary" className="h-5">
                preview only
              </Badge>
            ) : null}
          </div>
          <TabsList>
            <TabsTrigger value="raw" disabled={!selectedType}>
              Raw
            </TabsTrigger>
            <TabsTrigger value="hex" disabled={!selectedType}>
              Hex
            </TabsTrigger>
            <TabsTrigger value="preview" disabled={!selectedType}>
              Preview
            </TabsTrigger>
          </TabsList>
        </div>

        {selectedType ? (
          <div className="flex min-h-0 flex-1 flex-col p-4">
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">category</span>
                <span>{selectedType.category}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">size</span>
                <span>{formatSize(selectedType.size)}</span>
              </div>
            </div>

            <div className="mt-3 flex min-h-0 flex-1 flex-col">
              <TabsContent value="raw" className="flex min-h-0 flex-1 flex-col">
                {isTextareaDisplayLimited ? <div className="mb-2 text-xs text-muted-foreground">仅显示前 256 KB（数据完整）</div> : null}
                {selectedType.category === 'text' ? (
                  <Textarea
                    className="min-h-0 flex-1 resize-none text-sm"
                    value={rawText}
                    onChange={isTextareaDisplayLimited ? undefined : (e) => onUpdateSelectedText(e.target.value)}
                    readOnly={isTextareaDisplayLimited}
                  />
                ) : (
                  <Textarea className="min-h-0 flex-1 resize-none font-mono text-xs" value={rawText} readOnly />
                )}
              </TabsContent>

              <TabsContent value="hex" className="flex min-h-0 flex-1 flex-col">
                {hexError ? <div className="mb-3 text-sm text-muted-foreground">{hexError}</div> : null}
                <div className="min-h-0 flex-1 overflow-hidden rounded-md border bg-background">
                  <HexEditor data={hexData} nonce={hexNonce} onSetValue={onSetHexByte} showAscii showColumnLabels showRowLabels />
                </div>
              </TabsContent>

              <TabsContent value="preview" className="flex min-h-0 flex-1 flex-col">
                <PreviewContent
                  selectedType={selectedType}
                  rawText={rawText}
                  isTextareaDisplayLimited={isTextareaDisplayLimited}
                  rtfHtmlDoc={rtfHtmlDoc}
                  rtfRendering={rtfRendering}
                  rtfRenderError={rtfRenderError}
                />
              </TabsContent>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">No selection</div>
        )}
      </Tabs>
    </section>
  )
}

function PreviewContent({
  selectedType,
  rawText,
  isTextareaDisplayLimited,
  rtfHtmlDoc,
  rtfRendering,
  rtfRenderError,
}: {
  selectedType: ClipboardTypeSnapshot
  rawText: string
  isTextareaDisplayLimited: boolean
  rtfHtmlDoc: string
  rtfRendering: boolean
  rtfRenderError: string
}) {
  if (selectedType.category === 'image') {
    return (
      <div className="min-h-0 flex flex-1 items-center justify-center overflow-hidden rounded-md border bg-background p-3">
        <img className="max-h-full w-auto max-w-full rounded-md border bg-card object-contain" src={`data:image/*;base64,${selectedType.data}`} />
      </div>
    )
  }

  if (selectedType.type === 'public.html') {
    return <iframe className="min-h-0 flex-1 rounded-md border bg-background" sandbox="" srcDoc={tryBase64ToUtf8Lossy(selectedType.data)} />
  }

  if (selectedType.type === 'com.adobe.pdf') {
    return <iframe className="min-h-0 flex-1 rounded-md border bg-background" src={`data:application/pdf;base64,${selectedType.data}`} />
  }

  if (selectedType.type === 'public.rtf') {
    if (rtfRendering) {
      return (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border bg-background p-6 text-sm text-muted-foreground">
          Rendering...
        </div>
      )
    }
    if (rtfRenderError) {
      return (
        <div className="min-h-0 flex-1 overflow-auto rounded-md border bg-background p-3 text-xs text-destructive">{rtfRenderError}</div>
      )
    }
    if (rtfHtmlDoc) {
      return <iframe className="min-h-0 flex-1 rounded-md border bg-background" sandbox="" srcDoc={rtfHtmlDoc} />
    }
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border bg-background p-6 text-sm text-muted-foreground">
        No content
      </div>
    )
  }

  if (selectedType.category === 'text') {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {isTextareaDisplayLimited ? <div className="mb-2 text-xs text-muted-foreground">仅显示前 256 KB（数据完整）</div> : null}
        <Textarea className="min-h-0 flex-1 resize-none text-sm" value={rawText} readOnly />
      </div>
    )
  }

  return (
    <pre className="min-h-0 flex-1 overflow-auto rounded-md border bg-background p-3 text-xs text-muted-foreground">
      {tryBase64ToUtf8Lossy(selectedType.data)}
    </pre>
  )
}

import { Check, Download, PencilLine, Plus, Trash2, Upload, X } from 'lucide-react'
import type { ClipboardSnapshot, ClipboardTypeSnapshot } from '../../../types'
import { Badge } from '../../shared/ui/badge'
import { Button } from '../../shared/ui/button'
import { Input } from '../../shared/ui/input'
import { ScrollArea } from '../../shared/ui/scroll-area'
import { cn } from '../../../lib/utils'
import { formatPasteboardName } from '../../../lib/clipboardFormat'
import type { ClipboardSelection, TypeEditingState } from '../model'
import { FitTruncateMiddleText } from './FitTruncateMiddleText'

export function ClipboardSidebar({
  draft,
  loading,
  downloading,
  uploading,
  selected,
  editing,
  onAddItem,
  onRemoveItem,
  onAddType,
  onSelect,
  onBeginEditType,
  onSaveEditing,
  onCancelEditing,
  onChangeEditingValue,
  onTriggerUpload,
  onDownloadTypeData,
  onRemoveType,
}: {
  draft: ClipboardSnapshot | null
  loading: boolean
  downloading: boolean
  uploading: boolean
  selected: ClipboardSelection | null
  editing: TypeEditingState | null
  onAddItem: (pbIndex: number) => void
  onRemoveItem: (pbIndex: number, itemIndex: number) => void
  onAddType: (pbIndex: number, itemIndex: number) => void
  onSelect: (sel: ClipboardSelection | null) => void
  onBeginEditType: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  onSaveEditing: () => void
  onCancelEditing: () => void
  onChangeEditingValue: (next: string) => void
  onTriggerUpload: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  onDownloadTypeData: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  onRemoveType: (pbIndex: number, itemIndex: number, typeIndex: number) => void
}) {
  return (
    <aside className="min-w-0 flex-[2] min-h-0 flex flex-col">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-foreground">Items</div>
      </div>

      <div className="mt-3 flex-1 min-h-0 rounded-lg border bg-card">
        <ScrollArea className="h-full">
          <div className="min-w-0 w-full space-y-3 p-3">
            {(draft?.pasteboards ?? []).map((pb, pbIndex) => (
              <div key={pb.name} className="min-w-0 rounded-md border bg-background/50">
                <div className="flex min-w-0 items-center justify-between gap-2 border-b px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="truncate font-medium">{formatPasteboardName(pb.name)}</div>
                    <Badge variant="outline" className="h-5">
                      {pb.items.length}
                    </Badge>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => onAddItem(pbIndex)} disabled={loading}>
                    <Plus className="mr-2 h-4 w-4" />
                    Item
                  </Button>
                </div>

                <div className="space-y-3 p-3">
                  {pb.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="min-w-0 rounded-md border bg-card">
                      <div className="group flex min-w-0 items-center justify-between gap-2 border-b px-3 py-2">
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-medium">Item {itemIndex}</div>
                          <span className="text-xs text-muted-foreground">({item.types.length})</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100 disabled:pointer-events-none disabled:opacity-0"
                            onClick={() => onRemoveItem(pbIndex, itemIndex)}
                            disabled={loading}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => onAddType(pbIndex, itemIndex)} disabled={loading}>
                            <Plus className="mr-2 h-4 w-4" />
                            Type
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2 p-3">
                        {item.types.map((t, typeIndex) => (
                          <TypeRow
                            key={`${itemIndex}-${typeIndex}`}
                            t={t}
                            pbIndex={pbIndex}
                            itemIndex={itemIndex}
                            typeIndex={typeIndex}
                            isSelected={Boolean(
                              selected &&
                                selected.pasteboardIndex === pbIndex &&
                                selected.itemIndex === itemIndex &&
                                selected.typeIndex === typeIndex,
                            )}
                            editing={editing}
                            loading={loading}
                            downloading={downloading}
                            uploading={uploading}
                            onSelect={onSelect}
                            onBeginEditType={onBeginEditType}
                            onSaveEditing={onSaveEditing}
                            onCancelEditing={onCancelEditing}
                            onChangeEditingValue={onChangeEditingValue}
                            onTriggerUpload={onTriggerUpload}
                            onDownloadTypeData={onDownloadTypeData}
                            onRemoveType={onRemoveType}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </aside>
  )
}

function TypeRow({
  t,
  pbIndex,
  itemIndex,
  typeIndex,
  isSelected,
  editing,
  loading,
  downloading,
  uploading,
  onSelect,
  onBeginEditType,
  onSaveEditing,
  onCancelEditing,
  onChangeEditingValue,
  onTriggerUpload,
  onDownloadTypeData,
  onRemoveType,
}: {
  t: ClipboardTypeSnapshot
  pbIndex: number
  itemIndex: number
  typeIndex: number
  isSelected: boolean
  editing: TypeEditingState | null
  loading: boolean
  downloading: boolean
  uploading: boolean
  onSelect: (sel: ClipboardSelection | null) => void
  onBeginEditType: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  onSaveEditing: () => void
  onCancelEditing: () => void
  onChangeEditingValue: (next: string) => void
  onTriggerUpload: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  onDownloadTypeData: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  onRemoveType: (pbIndex: number, itemIndex: number, typeIndex: number) => void
}) {
  const isEditing =
    editing?.pasteboardIndex === pbIndex && editing?.itemIndex === itemIndex && editing?.typeIndex === typeIndex

  return (
    <div
      role={isEditing ? undefined : 'button'}
      tabIndex={isEditing ? undefined : 0}
      aria-pressed={isSelected}
      onClick={() => {
        if (isEditing) return
        onSelect({ pasteboardIndex: pbIndex, itemIndex, typeIndex })
      }}
      onKeyDown={(e) => {
        if (isEditing) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect({ pasteboardIndex: pbIndex, itemIndex, typeIndex })
        }
      }}
      className={cn(
        'group relative flex w-full min-w-0 items-center rounded-md border px-2 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background',
        isSelected ? 'bg-accent' : 'bg-background hover:bg-accent/50',
        isEditing ? 'cursor-default' : 'cursor-pointer',
      )}
    >
      {isEditing ? (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Input
            value={editing.value}
            className="h-8 font-mono text-xs"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            onChange={(e) => onChangeEditingValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSaveEditing()
              if (e.key === 'Escape') onCancelEditing()
            }}
          />
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onSaveEditing}>
            <Check className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onCancelEditing}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <>
          <div className="min-w-0 flex-1 overflow-hidden text-left">
            <FitTruncateMiddleText value={t.type} className="block w-full min-w-0 font-mono text-xs text-foreground" title={t.type} />
          </div>

          <div className="absolute right-1 top-1/2 z-10 -translate-y-1/2 flex items-center gap-1 rounded-md bg-background/95 p-0.5 shadow-sm opacity-0 pointer-events-none transition-opacity group-hover:opacity-100 group-hover:pointer-events-auto">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onTriggerUpload(pbIndex, itemIndex, typeIndex)
              }}
              disabled={loading || downloading || uploading}
            >
              <Upload className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onDownloadTypeData(pbIndex, itemIndex, typeIndex)
              }}
              disabled={loading || downloading || uploading}
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onBeginEditType(pbIndex, itemIndex, typeIndex)
              }}
              disabled={loading || downloading || uploading}
            >
              <PencilLine className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onRemoveType(pbIndex, itemIndex, typeIndex)
              }}
              disabled={loading || downloading || uploading}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

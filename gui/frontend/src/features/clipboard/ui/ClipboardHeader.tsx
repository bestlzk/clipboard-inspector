import { Separator } from '../../shared/ui/separator'
import { Button } from '../../shared/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../shared/ui/select'
import type { PasteboardName } from '../../../types'

export function ClipboardHeader({
  pasteboard,
  loading,
  onPasteboardChange,
  onRead,
  onWrite,
}: {
  pasteboard: PasteboardName
  loading: boolean
  onPasteboardChange: (pb: PasteboardName) => void
  onRead: () => void
  onWrite: () => void
}) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="text-lg font-semibold leading-none">Clipboard Inspector</div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Pasteboard</span>
            <Select value={pasteboard} onValueChange={(next: string) => onPasteboardChange(next as PasteboardName)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="drag">Drag</SelectItem>
                <SelectItem value="find">Find</SelectItem>
                <SelectItem value="font">Font</SelectItem>
                <SelectItem value="ruler">Ruler</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator orientation="vertical" className="h-6" />

          <Button variant="outline" onClick={onRead} disabled={loading}>
            Read
          </Button>
          <Button onClick={onWrite} disabled={loading}>
            Write
          </Button>
        </div>
      </div>
    </header>
  )
}


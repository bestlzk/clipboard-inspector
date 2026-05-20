import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { readClipboard, writeClipboard } from '../../../lib/api'
import { base64ToBytes, bytesToBase64, tryBase64ToUtf8Lossy, tryBase64ToUtf8LossyLimit, utf8ToBase64 } from '../../../lib/base64'
import { deepClone } from '../../../lib/clone'
import { downloadBytes } from '../../../lib/download'
import { extensionForType } from '../../../lib/clipboardFormat'
import type { ClipboardSnapshot, ClipboardTypeSnapshot, ClipboardWriteRequest, PasteboardName } from '../../../types'
import { rtfBase64ToHtmlDocument } from '../../../lib/rtfPreview'
import { TEXTAREA_DISPLAY_LIMIT_BYTES, classifyClipboardType, getTypeSizeBytes } from '../model'
import type { ClipboardSelection, ClipboardView, TypeEditingState, UploadTarget } from '../model'

export type ClipboardInspectorState = {
  pasteboard: PasteboardName
  setPasteboard: (pb: PasteboardName) => void

  draft: ClipboardSnapshot | null
  selected: ClipboardSelection | null
  selectedType: ClipboardTypeSnapshot | null
  view: ClipboardView
  setView: (v: ClipboardView) => void

  loading: boolean
  downloading: boolean
  uploading: boolean
  error: string

  fileInputRef: React.RefObject<HTMLInputElement | null>
  onUploadFileChange: (e: ChangeEvent<HTMLInputElement>) => Promise<void>

  readSnapshot: (targetPasteboard?: PasteboardName, options?: { preserveSelection?: boolean }) => Promise<void>
  writeSnapshot: () => Promise<void>

  addItem: (pbIndex: number) => void
  removeItem: (pbIndex: number, itemIndex: number) => void
  addTypeToItem: (pbIndex: number, itemIndex: number) => void
  removeType: (pbIndex: number, itemIndex: number, typeIndex: number) => void

  editing: TypeEditingState | null
  beginEditType: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  setEditingValue: (next: string) => void
  saveEditing: () => void
  cancelEditing: () => void

  select: (sel: ClipboardSelection | null) => void

  triggerUpload: (pbIndex: number, itemIndex: number, typeIndex: number) => void
  downloadTypeData: (pbIndex: number, itemIndex: number, typeIndex: number) => Promise<void>

  rawText: string
  isTextareaDisplayLimited: boolean
  updateSelectedText: (nextText: string) => void

  hexError: string
  hexNonce: number
  hexData: Uint8Array
  setHexByte: (offset: number, value: number) => void

  rtfHtmlDoc: string
  rtfRendering: boolean
  rtfRenderError: string
}

export function useClipboardInspector(): ClipboardInspectorState {
  const [pasteboard, setPasteboard] = useState<PasteboardName>('general')
  const [draft, setDraft] = useState<ClipboardSnapshot | null>(null)
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploadTarget, setUploadTarget] = useState<UploadTarget | null>(null)

  const [selected, setSelected] = useState<ClipboardSelection | null>(null)
  const [editing, setEditing] = useState<TypeEditingState | null>(null)
  const [view, setView] = useState<ClipboardView>('raw')

  const [hexError, setHexError] = useState<string>('')
  const [hexNonce, setHexNonce] = useState<number>(0)
  const hexDataRef = useRef<Uint8Array>(new Uint8Array())
  const hexSourceRef = useRef<string>('')
  const hexDirtyRef = useRef<boolean>(false)
  const hexCommitTimerRef = useRef<number | null>(null)
  const hexTargetRef = useRef<ClipboardSelection | null>(null)

  const [rtfHtmlDoc, setRtfHtmlDoc] = useState<string>('')
  const [rtfRenderError, setRtfRenderError] = useState<string>('')
  const [rtfRendering, setRtfRendering] = useState(false)

  const selectedType: ClipboardTypeSnapshot | null = useMemo(() => {
    if (!draft || !selected) return null
    const pb = draft.pasteboards[selected.pasteboardIndex]
    const item = pb?.items[selected.itemIndex]
    const t = item?.types[selected.typeIndex]
    return t ?? null
  }, [draft, selected])

  const selectedRef = useRef<ClipboardSelection | null>(null)
  const selectedTypeIdRef = useRef<string | null>(null)
  useEffect(() => {
    selectedRef.current = selected
    selectedTypeIdRef.current = selectedType?.type ?? null
  }, [selected, selectedType])

  useEffect(() => {
    const category = selectedType?.category
    const type = selectedType?.type
    if (!type || !category) return
    if (category === 'image' || type === 'public.html' || type === 'com.adobe.pdf' || type === 'public.rtf') {
      setView('preview')
    } else {
      setView('raw')
    }
  }, [selectedType?.category, selectedType?.type])

  const setTypeDataAt = useCallback(
    (pasteboardIndex: number, itemIndex: number, typeIndex: number, nextBase64: string) => {
      if (!draft) return
      const normalized = nextBase64.replace(/\s+/g, '')
      const next = deepClone(draft)
      const t = next.pasteboards[pasteboardIndex]?.items[itemIndex]?.types[typeIndex] ?? null
      if (!t) return
      t.data = normalized
      t.size = getTypeSizeBytes({ ...t, data: normalized })
      setDraft(next)
    },
    [draft],
  )

  const setSelectedTypeData = useCallback(
    (nextBase64: string) => {
      if (!selected) return
      setTypeDataAt(selected.pasteboardIndex, selected.itemIndex, selected.typeIndex, nextBase64)
    },
    [selected, setTypeDataAt],
  )

  const updateSelectedText = useCallback(
    (nextText: string) => {
      setSelectedTypeData(utf8ToBase64(nextText))
    },
    [setSelectedTypeData],
  )

  const rawText = useMemo(() => {
    if (!selectedType) return ''
    const size = getTypeSizeBytes(selectedType)
    const shouldLimit = typeof size === 'number' && size > TEXTAREA_DISPLAY_LIMIT_BYTES
    return shouldLimit
      ? tryBase64ToUtf8LossyLimit(selectedType.data, TEXTAREA_DISPLAY_LIMIT_BYTES)
      : tryBase64ToUtf8Lossy(selectedType.data)
  }, [selectedType])

  const isTextareaDisplayLimited = useMemo(() => {
    if (!selectedType) return false
    const size = getTypeSizeBytes(selectedType)
    return typeof size === 'number' && size > TEXTAREA_DISPLAY_LIMIT_BYTES
  }, [selectedType])

  const readSnapshot = useCallback(
    async (targetPasteboard?: PasteboardName, options?: { preserveSelection?: boolean }) => {
      const preserveSelection = options?.preserveSelection ?? true
      setError('')
      setLoading(true)
      try {
        const prevSelected = preserveSelection ? selectedRef.current : null
        const prevSelectedType = preserveSelection ? selectedTypeIdRef.current : null
        const pb = (targetPasteboard ?? pasteboard) as PasteboardName
        const res = await readClipboard({ pasteboard: pb })
        const nextDraft = deepClone(res)
        setDraft(nextDraft)
        setEditing(null)
        if (prevSelected) {
          const pb2 = nextDraft.pasteboards[prevSelected.pasteboardIndex]
          if (!pb2 || pb2.items.length === 0) {
            setSelected(null)
          } else {
            const nextItemIndex = Math.max(0, Math.min(prevSelected.itemIndex, pb2.items.length - 1))
            const item2 = pb2.items[nextItemIndex]
            if (!item2 || item2.types.length === 0) {
              setSelected(null)
              return
            }

            let nextTypeIndex = prevSelected.typeIndex
            if (prevSelectedType) {
              const found = item2.types.findIndex((t) => t.type === prevSelectedType)
              if (found >= 0) nextTypeIndex = found
            }
            nextTypeIndex = Math.max(0, Math.min(nextTypeIndex, item2.types.length - 1))
            setSelected({
              pasteboardIndex: prevSelected.pasteboardIndex,
              itemIndex: nextItemIndex,
              typeIndex: nextTypeIndex,
            })
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
      }
    },
    [pasteboard],
  )

  const didAutoReadRef = useRef(false)
  useEffect(() => {
    if (didAutoReadRef.current) return
    didAutoReadRef.current = true
    void readSnapshot(undefined, { preserveSelection: false })
  }, [readSnapshot])

  const writeSnapshot = useCallback(async () => {
    if (!draft) {
      setError('Read Clipboard first')
      return
    }
    setError('')
    setLoading(true)
    try {
      const pbName = pasteboard
      const pb = draft.pasteboards.find((p) => p.name === pbName)
      const req: ClipboardWriteRequest = {
        pasteboard: pbName,
        items: (pb?.items ?? []).map((it) => ({
          types: it.types.map((t) => ({ type: t.type, data: t.data })),
        })),
      }
      await writeClipboard(req as ClipboardWriteRequest)
      await readSnapshot()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [draft, pasteboard, readSnapshot])

  const setHexByte = useCallback(
    (offset: number, value: number) => {
      const data = hexDataRef.current
      if (offset < 0 || offset >= data.length) return
      const v = Math.max(0, Math.min(255, value))
      if (data[offset] === v) return
      data[offset] = v
      hexDirtyRef.current = true
      setHexNonce((n) => n + 1)
      if (hexCommitTimerRef.current) window.clearTimeout(hexCommitTimerRef.current)
      const target = hexTargetRef.current ? { ...hexTargetRef.current } : null
      if (!target) return
      hexCommitTimerRef.current = window.setTimeout(() => {
        const b64 = bytesToBase64(hexDataRef.current)
        hexSourceRef.current = b64
        setTypeDataAt(target.pasteboardIndex, target.itemIndex, target.typeIndex, b64)
        hexDirtyRef.current = false
        hexCommitTimerRef.current = null
      }, 250)
    },
    [setTypeDataAt],
  )

  const selectedTypeData = selectedType?.data
  useEffect(() => {
    if (view !== 'hex') return
    if (!selectedTypeData || !selected) return

    if (
      hexTargetRef.current?.pasteboardIndex === selected.pasteboardIndex &&
      hexTargetRef.current?.itemIndex === selected.itemIndex &&
      hexTargetRef.current?.typeIndex === selected.typeIndex &&
      hexSourceRef.current === selectedTypeData
    ) {
      return
    }

    if (hexCommitTimerRef.current) {
      window.clearTimeout(hexCommitTimerRef.current)
      hexCommitTimerRef.current = null
    }

    hexTargetRef.current = { ...selected }

    try {
      hexDataRef.current = base64ToBytes(selectedTypeData)
      hexSourceRef.current = selectedTypeData
      hexDirtyRef.current = false
      setHexError('')
      setHexNonce((v) => v + 1)
    } catch {
      hexDataRef.current = new Uint8Array()
      hexSourceRef.current = selectedTypeData
      hexDirtyRef.current = false
      setHexError('Invalid base64 data')
      setHexNonce((v) => v + 1)
    }

    const target = { ...selected }
    return () => {
      if (hexCommitTimerRef.current) {
        window.clearTimeout(hexCommitTimerRef.current)
        hexCommitTimerRef.current = null
      }
      if (!hexDirtyRef.current) return
      const b64 = bytesToBase64(hexDataRef.current)
      setTypeDataAt(target.pasteboardIndex, target.itemIndex, target.typeIndex, b64)
      hexDirtyRef.current = false
      hexSourceRef.current = b64
    }
  }, [selected, selectedTypeData, setTypeDataAt, view])

  useEffect(() => {
    if (view !== 'preview') return
    if (selectedType?.type !== 'public.rtf') return
    if (!selectedType.data) return

    let cancelled = false
    setRtfRendering(true)
    setRtfRenderError('')
    setRtfHtmlDoc('')
    rtfBase64ToHtmlDocument(selectedType.data)
      .then((doc) => {
        if (cancelled) return
        setRtfHtmlDoc(doc)
      })
      .catch((e) => {
        if (cancelled) return
        setRtfRenderError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (cancelled) return
        setRtfRendering(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedType?.data, selectedType?.type, view])

  const addItem = useCallback(
    (pbIndex: number) => {
      if (!draft) return
      const next = deepClone(draft)
      next.pasteboards[pbIndex]?.items.push({ types: [] })
      setDraft(next)
    },
    [draft],
  )

  const removeItem = useCallback(
    (pbIndex: number, itemIndex: number) => {
      if (!draft) return
      const next = deepClone(draft)
      const pb = next.pasteboards[pbIndex]
      if (!pb) return
      pb.items.splice(itemIndex, 1)
      setDraft(next)
      setEditing(null)
      setSelected(null)
    },
    [draft],
  )

  const addTypeToItem = useCallback(
    (pbIndex: number, itemIndex: number) => {
      if (!draft) return
      const next = deepClone(draft)
      const item = next.pasteboards[pbIndex]?.items[itemIndex]
      if (!item) return
      const type = 'public.utf8-plain-text'
      item.types.push({
        type,
        category: classifyClipboardType(type),
        data: '',
        size: 0,
      })
      setDraft(next)
      const nextSelected = {
        pasteboardIndex: pbIndex,
        itemIndex,
        typeIndex: item.types.length - 1,
      }
      setSelected(nextSelected)
      setEditing({ ...nextSelected, value: type })
    },
    [draft],
  )

  const beginEditType = useCallback(
    (pbIndex: number, itemIndex: number, typeIndex: number) => {
      if (!draft) return
      const current = draft.pasteboards[pbIndex]?.items[itemIndex]?.types[typeIndex]
      if (!current) return
      setSelected({ pasteboardIndex: pbIndex, itemIndex, typeIndex })
      setEditing({ pasteboardIndex: pbIndex, itemIndex, typeIndex, value: current.type })
    },
    [draft],
  )

  const setEditingValue = useCallback((next: string) => {
    setEditing((cur) => (cur ? { ...cur, value: next } : cur))
  }, [])

  const saveEditing = useCallback(() => {
    if (!draft || !editing) return
    const nextType = editing.value.trim()
    if (!nextType) return
    const next = deepClone(draft)
    const t = next.pasteboards[editing.pasteboardIndex]?.items[editing.itemIndex]?.types[editing.typeIndex]
    if (!t) return
    t.type = nextType
    t.category = classifyClipboardType(nextType)
    setDraft(next)
    setEditing(null)
  }, [draft, editing])

  const cancelEditing = useCallback(() => setEditing(null), [])

  const removeType = useCallback(
    (pbIndex: number, itemIndex: number, typeIndex: number) => {
      if (!draft) return
      const next = deepClone(draft)
      const item = next.pasteboards[pbIndex]?.items[itemIndex]
      if (!item) return
      item.types.splice(typeIndex, 1)
      setDraft(next)
      setEditing((cur) => {
        if (!cur) return null
        if (cur.pasteboardIndex !== pbIndex || cur.itemIndex !== itemIndex) return cur
        if (cur.typeIndex === typeIndex) return null
        if (cur.typeIndex > typeIndex) return { ...cur, typeIndex: cur.typeIndex - 1 }
        return cur
      })
      setSelected((cur) => {
        if (!cur) return cur
        if (cur.pasteboardIndex !== pbIndex || cur.itemIndex !== itemIndex) return cur
        if (cur.typeIndex === typeIndex) {
          const remaining = item.types.length
          if (remaining <= 0) return null
          return { pasteboardIndex: pbIndex, itemIndex, typeIndex: Math.min(typeIndex, remaining - 1) }
        }
        if (cur.typeIndex > typeIndex) return { ...cur, typeIndex: cur.typeIndex - 1 }
        return cur
      })
    },
    [draft],
  )

  const triggerUpload = useCallback((pbIndex: number, itemIndex: number, typeIndex: number) => {
    setUploadTarget({ pasteboardIndex: pbIndex, itemIndex, typeIndex })
    setSelected({ pasteboardIndex: pbIndex, itemIndex, typeIndex })
    fileInputRef.current?.click()
  }, [])

  const onUploadFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] ?? null
      e.target.value = ''
      if (!file || !uploadTarget) return
      setError('')
      setUploading(true)
      try {
        const buf = await file.arrayBuffer()
        const bytes = new Uint8Array(buf)
        const b64 = bytesToBase64(bytes)
        setDraft((prev) => {
          if (!prev) return prev
          const next = deepClone(prev)
          const t =
            next.pasteboards[uploadTarget.pasteboardIndex]?.items[uploadTarget.itemIndex]?.types[uploadTarget.typeIndex] ??
            null
          if (!t) return prev
          t.data = b64
          t.size = bytes.length
          return next
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
      } finally {
        setUploading(false)
        setUploadTarget(null)
      }
    },
    [uploadTarget],
  )

  const downloadTypeData = useCallback(
    async (pbIndex: number, itemIndex: number, typeIndex: number) => {
      if (!draft) return
      setError('')
      setDownloading(true)
      try {
        const pb = draft.pasteboards[pbIndex]
        const item = pb?.items[itemIndex]
        const t = item?.types[typeIndex]
        if (!pb || !item || !t) throw new Error('Selection not found')

        if (!t.data) throw new Error('No data to download')

        const bytes = base64ToBytes(t.data)
        const ext = extensionForType(t.type)
        const safeType = t.type.replace(/[^a-zA-Z0-9._-]+/g, '_')
        await downloadBytes(`item-${itemIndex}-${safeType}.${ext}`, bytes)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setDownloading(false)
      }
    },
    [draft],
  )

  const select = useCallback((sel: ClipboardSelection | null) => setSelected(sel), [])

  const setPasteboardAndReset = useCallback(
    (pb: PasteboardName) => {
      setPasteboard(pb)
      setDraft(null)
      setSelected(null)
      setEditing(null)
      if (!loading) {
        void readSnapshot(pb)
      }
    },
    [loading, readSnapshot],
  )

  return {
    pasteboard,
    setPasteboard: setPasteboardAndReset,
    draft,
    selected,
    selectedType,
    view,
    setView,
    loading,
    downloading,
    uploading,
    error,
    fileInputRef,
    onUploadFileChange,
    readSnapshot,
    writeSnapshot,
    addItem,
    removeItem,
    addTypeToItem,
    removeType,
    editing,
    beginEditType,
    setEditingValue,
    saveEditing,
    cancelEditing,
    select,
    triggerUpload,
    downloadTypeData,
    rawText,
    isTextareaDisplayLimited,
    updateSelectedText,
    hexError,
    hexNonce,
    hexData: hexDataRef.current,
    setHexByte,
    rtfHtmlDoc,
    rtfRendering,
    rtfRenderError,
  }
}

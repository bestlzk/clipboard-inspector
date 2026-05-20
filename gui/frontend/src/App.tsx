import { ClipboardDetail, ClipboardHeader, ClipboardSidebar, ErrorBanner, useClipboardInspector } from './features/clipboard'

function App() {
  const {
    pasteboard,
    setPasteboard,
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
    hexData,
    setHexByte,
    rtfHtmlDoc,
    rtfRendering,
    rtfRenderError,
  } = useClipboardInspector()

  return (
    <div className="flex h-full flex-col">
      <input ref={fileInputRef} type="file" className="hidden" onChange={onUploadFileChange} />

      <ClipboardHeader
        pasteboard={pasteboard}
        loading={loading}
        onPasteboardChange={setPasteboard}
        onRead={() => void readSnapshot()}
        onWrite={() => void writeSnapshot()}
      />

      <ErrorBanner message={error} />

      <div className="mx-auto flex w-full max-w-[1400px] flex-1 min-h-0 gap-4 px-4 py-4">
        <ClipboardSidebar
          draft={draft}
          loading={loading}
          downloading={downloading}
          uploading={uploading}
          selected={selected}
          editing={editing}
          onAddItem={addItem}
          onRemoveItem={removeItem}
          onAddType={addTypeToItem}
          onSelect={select}
          onBeginEditType={beginEditType}
          onSaveEditing={saveEditing}
          onCancelEditing={cancelEditing}
          onChangeEditingValue={setEditingValue}
          onTriggerUpload={triggerUpload}
          onDownloadTypeData={(pbIndex, itemIndex, typeIndex) => void downloadTypeData(pbIndex, itemIndex, typeIndex)}
          onRemoveType={removeType}
        />

        <ClipboardDetail
          selectedType={selectedType}
          view={view}
          onViewChange={setView}
          rawText={rawText}
          isTextareaDisplayLimited={isTextareaDisplayLimited}
          onUpdateSelectedText={updateSelectedText}
          hexError={hexError}
          hexNonce={hexNonce}
          hexData={hexData}
          onSetHexByte={setHexByte}
          rtfHtmlDoc={rtfHtmlDoc}
          rtfRendering={rtfRendering}
          rtfRenderError={rtfRenderError}
        />
      </div>
    </div>
  )
}

export default App

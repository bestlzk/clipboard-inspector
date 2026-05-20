package models

type PasteboardName string

const (
	PasteboardGeneral PasteboardName = "general"
	PasteboardDrag    PasteboardName = "drag"
	PasteboardFind    PasteboardName = "find"
	PasteboardFont    PasteboardName = "font"
	PasteboardRuler   PasteboardName = "ruler"
)

var AllPasteboards = []PasteboardName{
	PasteboardGeneral,
	PasteboardDrag,
	PasteboardFind,
	PasteboardFont,
	PasteboardRuler,
}

type SystemType string

const (
	SystemMacOS   SystemType = "macos"
	SystemWindows SystemType = "windows"
)

type ClipboardTypeSnapshot struct {
	Type     string `json:"type"`
	Category string `json:"category"`
	Data     string `json:"data"`
	Size     int    `json:"size"`
}

type ClipboardItemSnapshot struct {
	Types []ClipboardTypeSnapshot `json:"types"`
}

type PasteboardSnapshot struct {
	Name  PasteboardName          `json:"name"`
	Items []ClipboardItemSnapshot `json:"items"`
}

type ClipboardSnapshot struct {
	System      SystemType           `json:"system"`
	Pasteboards []PasteboardSnapshot `json:"pasteboards"`
}

type ClipboardWriteType struct {
	Type string `json:"type"`
	Data string `json:"data"`
}

type ClipboardWriteItem struct {
	Types []ClipboardWriteType `json:"types"`
}

type ClipboardWriteRequest struct {
	Pasteboard PasteboardName       `json:"pasteboard"`
	Items      []ClipboardWriteItem `json:"items"`
}

type ErrorBody struct {
	Code    string         `json:"code"`
	Message string         `json:"message"`
	Details map[string]any `json:"details,omitempty"`
}

type ErrorResponse struct {
	Error ErrorBody `json:"error"`
}

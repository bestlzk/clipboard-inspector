package platform

import "github.com/bestlzk/clipboard-inspector/internal/models"

type Writer interface {
	AddItem() (int, error)
	SetTypeData(itemIndex int, typ string, data []byte) error
	Commit() error
	Close()
}

type ClipboardPlatform interface {
	System() models.SystemType
	DefaultPasteboards() []models.PasteboardName
	ReadPasteboard(name models.PasteboardName) (models.PasteboardSnapshot, error)
	NewWriter(pasteboard models.PasteboardName) (Writer, error)
}

var current ClipboardPlatform

func Current() ClipboardPlatform {
	return current
}

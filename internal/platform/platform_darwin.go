//go:build darwin && cgo

package platform

import (
	"github.com/bestlzk/clipboard-inspector/internal/models"
	"github.com/bestlzk/clipboard-inspector/internal/platform/macos"
)

type macosPlatform struct{}

func (macosPlatform) System() models.SystemType {
	return models.SystemMacOS
}

func (macosPlatform) DefaultPasteboards() []models.PasteboardName {
	return models.AllPasteboards
}

func (macosPlatform) ReadPasteboard(name models.PasteboardName) (models.PasteboardSnapshot, error) {
	return macos.ReadPasteboard(name)
}

func (macosPlatform) NewWriter(pasteboard models.PasteboardName) (Writer, error) {
	return macos.NewWriter(pasteboard)
}

func init() {
	current = macosPlatform{}
}

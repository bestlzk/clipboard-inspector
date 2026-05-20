//go:build darwin && !cgo

package platform

import (
	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/models"
)

type darwinNoCGOPlatform struct{}

func (darwinNoCGOPlatform) System() models.SystemType {
	return models.SystemMacOS
}

func (darwinNoCGOPlatform) DefaultPasteboards() []models.PasteboardName {
	return models.AllPasteboards
}

func (darwinNoCGOPlatform) ReadPasteboard(_ models.PasteboardName) (models.PasteboardSnapshot, error) {
	return models.PasteboardSnapshot{}, apperror.NewFromCode("READ_FAILED", "cgo is required on macos", nil)
}

func (darwinNoCGOPlatform) NewWriter(_ models.PasteboardName) (Writer, error) {
	return nil, apperror.NewFromCode("WRITE_FAILED", "cgo is required on macos", nil)
}

func init() {
	current = darwinNoCGOPlatform{}
}

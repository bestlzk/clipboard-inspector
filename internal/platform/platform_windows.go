//go:build windows

package platform

import (
	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/models"
)

type windowsPlatform struct{}

func (windowsPlatform) System() models.SystemType {
	return models.SystemWindows
}

func (windowsPlatform) DefaultPasteboards() []models.PasteboardName {
	return nil
}

func (windowsPlatform) ReadPasteboard(_ models.PasteboardName) (models.PasteboardSnapshot, error) {
	return models.PasteboardSnapshot{}, apperror.NewFromCode("READ_FAILED", "windows is not implemented", nil)
}

func (windowsPlatform) NewWriter(_ models.PasteboardName) (Writer, error) {
	return nil, apperror.NewFromCode("WRITE_FAILED", "windows is not implemented", nil)
}

func init() {
	current = windowsPlatform{}
}

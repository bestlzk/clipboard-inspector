//go:build !darwin && !windows

package platform

import (
	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/models"
	"runtime"
)

type unsupportedPlatform struct{}

func (unsupportedPlatform) System() models.SystemType {
	return models.SystemType(runtime.GOOS)
}

func (unsupportedPlatform) DefaultPasteboards() []models.PasteboardName {
	return nil
}

func (unsupportedPlatform) ReadPasteboard(_ models.PasteboardName) (models.PasteboardSnapshot, error) {
	return models.PasteboardSnapshot{}, apperror.NewFromCode("READ_FAILED", "unsupported system", map[string]any{"system": runtime.GOOS})
}

func (unsupportedPlatform) NewWriter(_ models.PasteboardName) (Writer, error) {
	return nil, apperror.NewFromCode("WRITE_FAILED", "unsupported system", map[string]any{"system": runtime.GOOS})
}

func init() {
	current = unsupportedPlatform{}
}

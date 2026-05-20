package main

import (
	"context"
	"encoding/base64"
	"os"
	"path/filepath"

	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/clipboard"
	"github.com/bestlzk/clipboard-inspector/internal/models"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

type App struct {
	ctx context.Context
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

func (a *App) shutdown(ctx context.Context) {}

func (a *App) ReadClipboard(pasteboard string) (models.ClipboardSnapshot, error) {
	if pasteboard == "" {
		return clipboard.ReadSnapshot(nil)
	}
	pb := models.PasteboardName(pasteboard)
	return clipboard.ReadSnapshot(&pb)
}

func (a *App) WriteClipboard(req models.ClipboardWriteRequest) error {
	return clipboard.Write(req)
}

func (a *App) SaveBytes(defaultFilename string, dataBase64 string) (string, error) {
	if a.ctx == nil {
		return "", apperror.NewFromCode("WRITE_FAILED", "app is not initialized", nil)
	}

	decoded, err := base64.StdEncoding.Strict().DecodeString(dataBase64)
	if err != nil {
		decoded, err = base64.RawStdEncoding.Strict().DecodeString(dataBase64)
		if err != nil {
			return "", apperror.NewFromCode("BASE64_DECODE_FAILED", "invalid base64 data", map[string]any{"error": err.Error()})
		}
	}

	name := filepath.Base(defaultFilename)
	if name == "" || name == "." || name == string(filepath.Separator) {
		name = "download.bin"
	}

	path, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: name,
	})
	if err != nil {
		return "", apperror.NewFromCode("WRITE_FAILED", "failed to open save dialog", map[string]any{"error": err.Error()})
	}
	if path == "" {
		return "", nil
	}

	if err := os.WriteFile(path, decoded, 0o644); err != nil {
		return "", apperror.NewFromCode("WRITE_FAILED", "failed to write file", map[string]any{"error": err.Error()})
	}
	return path, nil
}

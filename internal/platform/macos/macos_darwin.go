//go:build darwin && cgo

package macos

/*
#cgo CFLAGS: -x objective-c -fobjc-arc
#cgo LDFLAGS: -framework AppKit -framework Foundation -framework UniformTypeIdentifiers
#include <stdlib.h>

char* CI_ReadPasteboardJSON(const char* name, char** errJSON);
void* CI_WriterNew(const char* pasteboardName, char** errJSON);
int CI_WriterAddItem(void* writer, char** errJSON);
int CI_WriterSetTypeData(void* writer, int itemIndex, const char* type, const void* data, int dataLen, char** errJSON);
int CI_WriterCommit(void* writer, char** errJSON);
void CI_WriterFree(void* writer);
*/
import "C"

import (
	"encoding/json"
	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/models"
	"unsafe"
)

func errorFromNativeJSON(fallbackCode, fallbackMessage string, errJSON *C.char) error {
	s := C.GoString(errJSON)
	var resp models.ErrorResponse
	if json.Unmarshal([]byte(s), &resp) == nil && resp.Error.Code != "" {
		return apperror.NewFromCode(resp.Error.Code, resp.Error.Message, resp.Error.Details)
	}
	return apperror.NewFromCode(fallbackCode, fallbackMessage, map[string]any{"error": s})
}

func ReadPasteboard(name models.PasteboardName) (models.PasteboardSnapshot, error) {
	cName := C.CString(string(name))
	defer C.free(unsafe.Pointer(cName))

	var errJSON *C.char
	out := C.CI_ReadPasteboardJSON(cName, &errJSON)
	if errJSON != nil {
		defer C.free(unsafe.Pointer(errJSON))
		return models.PasteboardSnapshot{}, errorFromNativeJSON("READ_FAILED", "native error", errJSON)
	}
	if out == nil {
		return models.PasteboardSnapshot{}, apperror.NewFromCode("READ_FAILED", "native error", nil)
	}
	defer C.free(unsafe.Pointer(out))

	var pb models.PasteboardSnapshot
	if err := json.Unmarshal([]byte(C.GoString(out)), &pb); err != nil {
		return models.PasteboardSnapshot{}, apperror.NewFromCode("READ_FAILED", "failed to decode native result", map[string]any{"error": err.Error()})
	}
	return pb, nil
}

type Writer struct {
	handle unsafe.Pointer
}

func NewWriter(pasteboard models.PasteboardName) (*Writer, error) {
	cName := C.CString(string(pasteboard))
	defer C.free(unsafe.Pointer(cName))

	var errJSON *C.char
	h := C.CI_WriterNew(cName, &errJSON)
	if errJSON != nil {
		defer C.free(unsafe.Pointer(errJSON))
		return nil, errorFromNativeJSON("WRITE_FAILED", "native error", errJSON)
	}
	if h == nil {
		return nil, apperror.NewFromCode("WRITE_FAILED", "native error", nil)
	}
	return &Writer{handle: h}, nil
}

func (w *Writer) AddItem() (int, error) {
	var errJSON *C.char
	idx := C.CI_WriterAddItem(w.handle, &errJSON)
	if errJSON != nil {
		defer C.free(unsafe.Pointer(errJSON))
		return 0, errorFromNativeJSON("WRITE_FAILED", "native error", errJSON)
	}
	if idx < 0 {
		return 0, apperror.NewFromCode("WRITE_FAILED", "native error", nil)
	}
	return int(idx), nil
}

func (w *Writer) SetTypeData(itemIndex int, typ string, data []byte) error {
	cType := C.CString(typ)
	defer C.free(unsafe.Pointer(cType))

	var ptr unsafe.Pointer
	if len(data) > 0 {
		ptr = unsafe.Pointer(&data[0])
	}

	var errJSON *C.char
	rc := C.CI_WriterSetTypeData(w.handle, C.int(itemIndex), cType, ptr, C.int(len(data)), &errJSON)
	if errJSON != nil {
		defer C.free(unsafe.Pointer(errJSON))
		return errorFromNativeJSON("WRITE_FAILED", "native error", errJSON)
	}
	if rc != 0 {
		return apperror.NewFromCode("WRITE_FAILED", "native error", nil)
	}
	return nil
}

func (w *Writer) Commit() error {
	var errJSON *C.char
	rc := C.CI_WriterCommit(w.handle, &errJSON)
	if errJSON != nil {
		defer C.free(unsafe.Pointer(errJSON))
		return errorFromNativeJSON("WRITE_FAILED", "native error", errJSON)
	}
	if rc != 0 {
		return apperror.NewFromCode("WRITE_FAILED", "native error", nil)
	}
	return nil
}

func (w *Writer) Close() {
	if w == nil || w.handle == nil {
		return
	}
	C.CI_WriterFree(w.handle)
	w.handle = nil
}

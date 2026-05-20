package clipboard

import (
	"encoding/base64"

	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/models"
	"github.com/bestlzk/clipboard-inspector/internal/platform"
)

func ReadSnapshot(pasteboard *models.PasteboardName) (models.ClipboardSnapshot, error) {
	p := platform.Current()
	if p == nil {
		return models.ClipboardSnapshot{}, apperror.NewFromCode("READ_FAILED", "platform is not initialized", nil)
	}

	var names []models.PasteboardName
	if pasteboard != nil {
		names = []models.PasteboardName{*pasteboard}
	} else {
		names = p.DefaultPasteboards()
		if len(names) == 0 {
			return models.ClipboardSnapshot{}, apperror.NewFromCode("INVALID_ARGUMENT", "pasteboard is required on this platform", nil)
		}
	}

	var pasteboards []models.PasteboardSnapshot

	for _, name := range names {
		pb, err := p.ReadPasteboard(name)
		if err != nil {
			return models.ClipboardSnapshot{}, err
		}
		pasteboards = append(pasteboards, pb)
	}

	return models.ClipboardSnapshot{
		System:      p.System(),
		Pasteboards: pasteboards,
	}, nil
}

func Write(req models.ClipboardWriteRequest) error {
	p := platform.Current()
	if p == nil {
		return apperror.NewFromCode("WRITE_FAILED", "platform is not initialized", nil)
	}

	decoded := make([][][]byte, 0, len(req.Items))
	for i, item := range req.Items {
		itemDecoded := make([][]byte, 0, len(item.Types))
		for j, t := range item.Types {
			b, err := base64.StdEncoding.Strict().DecodeString(t.Data)
			if err != nil {
				b, err = base64.RawStdEncoding.Strict().DecodeString(t.Data)
				if err != nil {
					return apperror.NewFromCode(
						"BASE64_DECODE_FAILED",
						"invalid base64 data",
						map[string]any{"item": i, "type_index": j, "type": t.Type},
					)
				}
			}
			itemDecoded = append(itemDecoded, b)
		}
		decoded = append(decoded, itemDecoded)
	}

	w, err := p.NewWriter(req.Pasteboard)
	if err != nil {
		return err
	}
	defer w.Close()

	for i, item := range req.Items {
		idx, err := w.AddItem()
		if err != nil {
			return err
		}
		if idx != i {
			return apperror.NewFromCode("WRITE_FAILED", "unexpected writer index", map[string]any{"expected": i, "got": idx})
		}
		for j, t := range item.Types {
			if err := w.SetTypeData(idx, t.Type, decoded[i][j]); err != nil {
				return err
			}
		}
	}

	return w.Commit()
}

package main

import (
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"

	"github.com/bestlzk/clipboard-inspector/internal/apperror"
	"github.com/bestlzk/clipboard-inspector/internal/clipboard"
	"github.com/bestlzk/clipboard-inspector/internal/models"
)

func main() {
	if len(os.Args) < 2 {
		usage()
		os.Exit(2)
	}

	switch os.Args[1] {
	case "help", "-h", "--help":
		usage()
		return
	case "health":
		runHealth()
		return
	case "read":
		runRead(os.Args[2:])
		return
	case "export":
		runExport(os.Args[2:])
		return
	case "write":
		runWrite(os.Args[2:])
		return
	default:
		usage()
		os.Exit(2)
	}
}

func usage() {
	fmt.Fprintln(os.Stderr, "Usage:")
	fmt.Fprintln(os.Stderr, "  clipi health")
	fmt.Fprintln(os.Stderr, "  clipi read   [--pasteboard general|drag|find|font|ruler] [--pretty]")
	fmt.Fprintln(os.Stderr, "  clipi export -o <file> [--pasteboard ...] [--pretty]")
	fmt.Fprintln(os.Stderr, "  clipi write  [--pasteboard ...] [--from <file>|--json <string>|--stdin]")
}

func runHealth() {
	enc := json.NewEncoder(os.Stdout)
	_ = enc.Encode(map[string]string{"ok": "true"})
}

func runRead(args []string) {
	fs := flag.NewFlagSet("read", flag.ContinueOnError)
	fs.SetOutput(io.Discard)

	var pb string
	var pretty bool

	fs.StringVar(&pb, "pasteboard", "", "")
	fs.BoolVar(&pretty, "pretty", true, "")

	if err := fs.Parse(args); err != nil {
		fatal(err)
	}

	var pbPtr *models.PasteboardName
	if pb != "" {
		v := models.PasteboardName(pb)
		pbPtr = &v
	}

	snap, err := clipboard.ReadSnapshot(pbPtr)
	if err != nil {
		fatal(err)
	}

	writeJSON(os.Stdout, snap, pretty)
}

func runExport(args []string) {
	fs := flag.NewFlagSet("export", flag.ContinueOnError)
	fs.SetOutput(io.Discard)

	var outPath string
	var pb string
	var pretty bool

	fs.StringVar(&outPath, "o", "", "")
	fs.StringVar(&pb, "pasteboard", "", "")
	fs.BoolVar(&pretty, "pretty", true, "")

	if err := fs.Parse(args); err != nil {
		fatal(err)
	}
	if outPath == "" {
		fatal(apperror.NewFromCode("INVALID_ARGUMENT", "missing -o", nil))
	}

	var pbPtr *models.PasteboardName
	if pb != "" {
		v := models.PasteboardName(pb)
		pbPtr = &v
	}

	snap, err := clipboard.ReadSnapshot(pbPtr)
	if err != nil {
		fatal(err)
	}

	f, err := os.Create(outPath)
	if err != nil {
		fatal(apperror.NewFromCode("WRITE_FAILED", "failed to create output file", map[string]any{"error": err.Error()}))
	}
	defer f.Close()

	writeJSON(f, snap, pretty)
}

func runWrite(args []string) {
	fs := flag.NewFlagSet("write", flag.ContinueOnError)
	fs.SetOutput(io.Discard)

	var pb string
	var fromPath string
	var jsonStr string
	var stdin bool

	fs.StringVar(&pb, "pasteboard", "", "")
	fs.StringVar(&fromPath, "from", "", "")
	fs.StringVar(&jsonStr, "json", "", "")
	fs.BoolVar(&stdin, "stdin", false, "")

	if err := fs.Parse(args); err != nil {
		fatal(err)
	}

	var payload []byte
	switch {
	case fromPath != "":
		b, err := os.ReadFile(fromPath)
		if err != nil {
			fatal(apperror.NewFromCode("READ_FAILED", "failed to read input file", map[string]any{"error": err.Error()}))
		}
		payload = b
	case jsonStr != "":
		payload = []byte(jsonStr)
	default:
		stdin = true
	}

	if stdin {
		b, err := io.ReadAll(os.Stdin)
		if err != nil {
			fatal(apperror.NewFromCode("READ_FAILED", "failed to read stdin", map[string]any{"error": err.Error()}))
		}
		payload = b
	}

	var req models.ClipboardWriteRequest
	if err := json.Unmarshal(payload, &req); err != nil {
		fatal(apperror.NewFromCode("INVALID_ARGUMENT", "invalid json", map[string]any{"error": err.Error()}))
	}

	if pb != "" {
		req.Pasteboard = models.PasteboardName(pb)
	}
	if req.Pasteboard == "" {
		fatal(apperror.NewFromCode("INVALID_ARGUMENT", "missing pasteboard", nil))
	}

	if err := clipboard.Write(req); err != nil {
		fatal(err)
	}

	enc := json.NewEncoder(os.Stdout)
	_ = enc.Encode(map[string]string{"ok": "true"})
}

func writeJSON(w io.Writer, v any, pretty bool) {
	if pretty {
		b, err := json.MarshalIndent(v, "", "  ")
		if err != nil {
			fatal(err)
		}
		_, _ = w.Write(append(b, '\n'))
		return
	}
	enc := json.NewEncoder(w)
	_ = enc.Encode(v)
}

func fatal(err error) {
	resp := models.ErrorResponse{
		Error: models.ErrorBody{
			Code:    "INTERNAL_ERROR",
			Message: "internal error",
			Details: map[string]any{"error": err.Error()},
		},
	}

	exitCode := 1
	var e *apperror.Error
	if errors.As(err, &e) && e != nil {
		resp = e.Response()
		if e.StatusCode >= 400 && e.StatusCode < 500 {
			exitCode = 2
		}
	}

	enc := json.NewEncoder(os.Stderr)
	_ = enc.Encode(resp)
	os.Exit(exitCode)
}

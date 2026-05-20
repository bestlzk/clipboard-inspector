package apperror

import "github.com/bestlzk/clipboard-inspector/internal/models"

type Error struct {
	Code       string
	Message    string
	Details    map[string]any
	StatusCode int
}

func (e *Error) Error() string {
	if e == nil {
		return ""
	}
	return e.Code + ": " + e.Message
}

func (e *Error) Response() models.ErrorResponse {
	return models.ErrorResponse{
		Error: models.ErrorBody{
			Code:    e.Code,
			Message: e.Message,
			Details: e.Details,
		},
	}
}

func New(code, message string, statusCode int, details map[string]any) *Error {
	return &Error{
		Code:       code,
		Message:    message,
		StatusCode: statusCode,
		Details:    details,
	}
}

func StatusCodeForCode(code string) int {
	switch code {
	case "INVALID_ARGUMENT", "BASE64_DECODE_FAILED", "PASTEBOARD_NOT_FOUND":
		return 400
	default:
		return 500
	}
}

func NewFromCode(code, message string, details map[string]any) *Error {
	return New(code, message, StatusCodeForCode(code), details)
}

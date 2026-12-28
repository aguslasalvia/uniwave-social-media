package utils

import (
	"errors"
	"io"
	"mime/multipart"
	"net/http"

	"uniwave/internal/interfaces"

	"github.com/gin-gonic/gin"
)

const (
	// MaxImageSize is the limit for a single image.
	MaxImageSize = 10 << 20 // 10 MB
	// MaxPostUploadSize is the limit for a whole post request, images included.
	MaxPostUploadSize = 40 << 20 // 40 MB
	// MaxAvatarUploadSize leaves room for the multipart overhead around one image.
	MaxAvatarUploadSize = MaxImageSize + 1<<20
	// MaxEventUploadSize leaves room for the event's fields next to its image.
	MaxEventUploadSize = MaxImageSize + 1<<20
)

// imageExtensions maps the accepted image types to the extension they are stored with.
var imageExtensions = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// ParseUploadForm reads a multipart body, rejecting it once it exceeds maxBytes.
func ParseUploadForm(c *gin.Context, maxBytes int64) (*multipart.Form, error) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxBytes)

	form, err := c.MultipartForm()
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			return nil, &interfaces.HTTPResponse{Code: http.StatusRequestEntityTooLarge, Message: "Upload is too large"}
		}
		return nil, &interfaces.HTTPResponse{Code: http.StatusBadRequest, Message: "Invalid form data"}
	}
	return form, nil
}

// CheckImage validates an uploaded image and returns its content type and
// extension. The type comes from the file's own bytes: the name and the
// Content-Type header are chosen by the client and cannot be trusted.
func CheckImage(fileHeader *multipart.FileHeader) (contentType, ext string, err error) {
	if fileHeader.Size > MaxImageSize {
		return "", "", &interfaces.HTTPResponse{Code: http.StatusRequestEntityTooLarge, Message: "Image is too large (max 10 MB)"}
	}

	file, err := fileHeader.Open()
	if err != nil {
		return "", "", err
	}
	defer file.Close()

	// DetectContentType looks at the first 512 bytes at most.
	head := make([]byte, 512)
	n, err := io.ReadFull(file, head)
	if err != nil && err != io.EOF && err != io.ErrUnexpectedEOF {
		return "", "", err
	}

	contentType = http.DetectContentType(head[:n])
	ext, ok := imageExtensions[contentType]
	if !ok {
		return "", "", &interfaces.HTTPResponse{Code: http.StatusUnsupportedMediaType, Message: "Only JPEG, PNG and WebP images are allowed"}
	}
	return contentType, ext, nil
}

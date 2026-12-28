package utils

import (
	"bytes"
	"errors"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"testing"

	"uniwave/internal/interfaces"

	"github.com/gin-gonic/gin"
)

var pngHeader = []byte("\x89PNG\r\n\x1a\n")

// parseUpload sends the content as "photo.jpg" through ParseUploadForm.
func parseUpload(t *testing.T, content []byte, maxBytes int64) (*multipart.FileHeader, error) {
	t.Helper()
	var body bytes.Buffer
	w := multipart.NewWriter(&body)
	part, err := w.CreateFormFile("image", "photo.jpg")
	if err != nil {
		t.Fatal(err)
	}
	part.Write(content)
	w.Close()

	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Request = httptest.NewRequest(http.MethodPost, "/", &body)
	c.Request.Header.Set("Content-Type", w.FormDataContentType())

	form, err := ParseUploadForm(c, maxBytes)
	if err != nil {
		return nil, err
	}
	return form.File["image"][0], nil
}

func assertCode(t *testing.T, err error, code int) {
	t.Helper()
	var httpErr *interfaces.HTTPResponse
	if !errors.As(err, &httpErr) || httpErr.Code != code {
		t.Errorf("got error %v, want code %d", err, code)
	}
}

func TestCheckImageUsesContentNotName(t *testing.T) {
	accepted := map[string][]byte{
		".png":  pngHeader,
		".jpg":  []byte("\xff\xd8\xff\xe0"),
		".webp": []byte("RIFF\x00\x00\x00\x00WEBPVP8 "),
	}
	for want, content := range accepted {
		fh, err := parseUpload(t, content, MaxAvatarUploadSize)
		if err != nil {
			t.Fatal(err)
		}
		if _, ext, err := CheckImage(fh); err != nil || ext != want {
			t.Errorf("got %q, %v; want %q", ext, err, want)
		}
	}

	rejected := map[string]string{
		"html": "<html><script>alert(1)</script></html>", "svg": "<svg xmlns='http://www.w3.org/2000/svg'/>",
		"pdf": "%PDF-1.4", "empty": "",
	}
	for name, content := range rejected {
		fh, err := parseUpload(t, []byte(content), MaxAvatarUploadSize)
		if err != nil {
			t.Fatal(name, err)
		}
		_, _, err = CheckImage(fh)
		assertCode(t, err, http.StatusUnsupportedMediaType)
	}
}

func TestUploadSizeLimits(t *testing.T) {
	image := make([]byte, MaxImageSize+1)
	copy(image, pngHeader)

	fh, err := parseUpload(t, image[:MaxImageSize], MaxAvatarUploadSize)
	if err != nil {
		t.Fatal(err)
	}
	if _, _, err := CheckImage(fh); err != nil {
		t.Errorf("image at the limit rejected: %v", err)
	}

	fh, err = parseUpload(t, image, MaxAvatarUploadSize)
	if err != nil {
		t.Fatal(err)
	}
	_, _, err = CheckImage(fh)
	assertCode(t, err, http.StatusRequestEntityTooLarge)

	_, err = parseUpload(t, image, 1<<20)
	assertCode(t, err, http.StatusRequestEntityTooLarge)
}

package utils

import (
	"testing"
	"time"
)

func TestPostCursor(t *testing.T) {
	const id = "3f2b8c1e-5d47-4a9b-8e21-7c6d5e4f3a2b"
	want := PostCursor{CreatedAt: time.UnixMicro(1783000000123456), ID: id}

	got, err := ParsePostCursor(want.String())
	if err != nil || !got.CreatedAt.Equal(want.CreatedAt) || got.ID != id {
		t.Errorf("got %+v, %v; want %+v", got, err, want)
	}

	for _, invalid := range []string{"", "abc", "123", "123_", "123_abc", "_" + id, "x_" + id} {
		if _, err := ParsePostCursor(invalid); err == nil {
			t.Errorf("cursor %q accepted", invalid)
		}
	}
}

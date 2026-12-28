package utils

import (
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
)

// PostCursor marks a position in a list of posts sorted by date. The ID breaks
// the tie between posts created at the same time.
type PostCursor struct {
	CreatedAt time.Time
	ID        string
}

// String encodes the cursor with microseconds, the precision PostgreSQL stores.
func (p PostCursor) String() string {
	return fmt.Sprintf("%d_%s", p.CreatedAt.UnixMicro(), p.ID)
}

// ParsePostCursor decodes a cursor built by PostCursor.String.
func ParsePostCursor(value string) (PostCursor, error) {
	micros, id, _ := strings.Cut(value, "_")
	createdAt, err := strconv.ParseInt(micros, 10, 64)
	if err != nil {
		return PostCursor{}, fmt.Errorf("invalid cursor")
	}
	if err := uuid.Validate(id); err != nil {
		return PostCursor{}, fmt.Errorf("invalid cursor")
	}
	return PostCursor{CreatedAt: time.UnixMicro(createdAt), ID: id}, nil
}

package utils

import (
	"strings"
	"unicode/utf8"
)

const (
	minPasswordLength = 8
	// bcrypt cannot hash more than 72 bytes.
	maxPasswordBytes = 72
)

// IsValidPassword reports whether a new password has an acceptable length.
func IsValidPassword(password string) bool {
	return utf8.RuneCountInString(password) >= minPasswordLength && len(password) <= maxPasswordBytes
}

// IsUniversityEmail reports whether the address belongs to a Uruguayan
// educational institution (any subdomain of edu.uy).
func IsUniversityEmail(email string) bool {
	return strings.HasSuffix(strings.ToLower(email), ".edu.uy")
}

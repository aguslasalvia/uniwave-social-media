package utils

import (
	"slices"
	"testing"
	"unicode/utf8"
)

func TestSearchPatterns(t *testing.T) {
	tests := []struct {
		search string
		want   []string
	}{
		{"", []string{}},
		{"   ", []string{}},
		{"Ana", []string{"%ana%"}},
		{"  Pérez   ANA ", []string{"%perez%", "%ana%"}},
		{"Ñandú", []string{"%nandu%"}},
		{"100%", []string{`%100\%%`}},
		{`a_b\c`, []string{`%a\_b\\c%`}},
		{"a b c d e f g", []string{"%a%", "%b%", "%c%", "%d%", "%e%"}},
	}
	for _, tt := range tests {
		if got := SearchPatterns(tt.search); !slices.Equal(got, tt.want) {
			t.Errorf("SearchPatterns(%q) = %q; want %q", tt.search, got, tt.want)
		}
	}
}

// Both lists are matched by position, here and in the database.
func TestAccentLettersMatch(t *testing.T) {
	if utf8.RuneCountInString(AccentedLetters) != utf8.RuneCountInString(PlainLetters) {
		t.Error("AccentedLetters and PlainLetters must have the same length")
	}
}

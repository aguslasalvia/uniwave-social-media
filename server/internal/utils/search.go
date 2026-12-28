package utils

import "strings"

// maxSearchTerms bounds the work a single search can ask of the database.
const maxSearchTerms = 5

// Accented letters and their plain versions, for searches to ignore accents.
// The database must apply the same replacement (see matchesSearch in models).
const (
	AccentedLetters = "áéíóúüñ"
	PlainLetters    = "aeiouun"
)

var searchReplacer = newSearchReplacer()

func newSearchReplacer() *strings.Replacer {
	// The LIKE wildcards are escaped so they are searched literally.
	pairs := []string{`\`, `\\`, `%`, `\%`, `_`, `\_`}
	plain := []rune(PlainLetters)
	for i, letter := range []rune(AccentedLetters) {
		pairs = append(pairs, string(letter), string(plain[i]))
	}
	return strings.NewReplacer(pairs...)
}

// SearchPatterns splits a search into words and returns a LIKE pattern for each
// one: lowercase, without accents and matching anywhere in the text.
func SearchPatterns(search string) []string {
	words := strings.Fields(strings.ToLower(search))
	if len(words) > maxSearchTerms {
		words = words[:maxSearchTerms]
	}

	patterns := make([]string, 0, len(words))
	for _, word := range words {
		patterns = append(patterns, "%"+searchReplacer.Replace(word)+"%")
	}
	return patterns
}

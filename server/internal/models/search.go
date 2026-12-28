package models

import (
	"fmt"

	"uniwave/internal/utils"

	"gorm.io/gorm"
)

// matchesSearch limits a query to the rows where every word of the search
// appears in the text. The text is a SQL expression, never user input.
func matchesSearch(text, search string) func(*gorm.DB) *gorm.DB {
	condition := fmt.Sprintf("translate(lower(%s), ?, ?) LIKE ?", text)
	return func(db *gorm.DB) *gorm.DB {
		for _, pattern := range utils.SearchPatterns(search) {
			db = db.Where(condition, utils.AccentedLetters, utils.PlainLetters, pattern)
		}
		return db
	}
}

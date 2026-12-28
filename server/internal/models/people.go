package models

import (
	"context"

	"uniwave/internal/config"
	"uniwave/internal/core"
	"uniwave/internal/dto"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	searchedUsersLimit  = 30
	suggestedUsersLimit = 10
	followListLimit     = 200
)

// SearchUsers finds students by name, username, career or university. The ones
// from the current user's university come first.
func SearchUsers(ctx context.Context, search, currentUserID string) ([]dto.UserSummaryDTO, error) {
	text := "concat_ws(' ', users.full_name, users.username, users.career, universities.name)"

	users := []dto.UserSummaryDTO{}
	err := config.DB.WithContext(ctx).
		Scopes(otherUsers(currentUserID), matchesSearch(text, search)).
		Order(clause.OrderBy{Expression: gorm.Expr(
			"users.university_id IS NOT DISTINCT FROM (SELECT university_id FROM users WHERE id = ?) DESC, users.full_name, users.id",
			currentUserID)}).
		Limit(searchedUsersLimit).
		Scan(&users).Error
	return users, err
}

// SuggestUsers returns students the current user does not follow yet: first the
// ones who already follow them, then the ones from their university and career.
func SuggestUsers(ctx context.Context, currentUserID string) ([]dto.UserSummaryDTO, error) {
	users := []dto.UserSummaryDTO{}
	err := config.DB.WithContext(ctx).
		Scopes(otherUsers(currentUserID)).
		Where("NOT EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = users.id)", currentUserID).
		Order(clause.OrderBy{Expression: gorm.Expr(
			`follows_me DESC,
				users.university_id IS NOT DISTINCT FROM (SELECT university_id FROM users WHERE id = ?) DESC,
				lower(users.career) IS NOT DISTINCT FROM (SELECT lower(career) FROM users WHERE id = ?) DESC,
				users.created_at DESC, users.id`,
			currentUserID, currentUserID)}).
		Limit(suggestedUsersLimit).
		Scan(&users).Error
	return users, err
}

// GetFollowers returns the users who follow the given one.
func GetFollowers(ctx context.Context, userID, currentUserID string) ([]dto.UserSummaryDTO, error) {
	return followList(ctx, "follows.follower_id = users.id AND follows.following_id = ?", userID, currentUserID)
}

// GetFollowing returns the users the given one follows.
func GetFollowing(ctx context.Context, userID, currentUserID string) ([]dto.UserSummaryDTO, error) {
	return followList(ctx, "follows.following_id = users.id AND follows.follower_id = ?", userID, currentUserID)
}

// followList returns the users linked to the given one by the join condition.
// The current user may be among them.
func followList(ctx context.Context, condition, userID, currentUserID string) ([]dto.UserSummaryDTO, error) {
	if _, err := FindActiveUser(ctx, userID); err != nil {
		return nil, err
	}

	users := []dto.UserSummaryDTO{}
	err := config.DB.WithContext(ctx).
		Scopes(userSummaries(currentUserID)).
		Joins("JOIN follows ON "+condition, userID).
		Order("users.full_name, users.id").
		Limit(followListLimit).
		Scan(&users).Error
	return users, err
}

// otherUsers selects the summary of every active user but the current one.
func otherUsers(currentUserID string) func(*gorm.DB) *gorm.DB {
	return func(db *gorm.DB) *gorm.DB {
		return db.Scopes(userSummaries(currentUserID)).Where("users.id <> ?", currentUserID)
	}
}

// userSummaries selects the summary of every active user.
func userSummaries(currentUserID string) func(*gorm.DB) *gorm.DB {
	return func(db *gorm.DB) *gorm.DB {
		return db.Model(&core.User{}).
			Select(`users.id, users.username, users.full_name, users.career, users.avatar,
				universities.name AS university,
				EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = users.id) AS followed_by_me,
				EXISTS (SELECT 1 FROM follows WHERE follower_id = users.id AND following_id = ?) AS follows_me`,
				currentUserID, currentUserID).
			Joins("LEFT JOIN universities ON universities.id = users.university_id").
			Where("users.status = ?", true)
	}
}

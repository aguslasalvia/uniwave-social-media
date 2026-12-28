package models

import (
	"context"
	"net/http"

	"uniwave/internal/config"
	"uniwave/internal/core"
	"uniwave/internal/interfaces"

	"gorm.io/gorm/clause"
)

// FollowUser makes followerID follow followingID. It is idempotent: if the
// relation already exists, it does nothing.
func FollowUser(ctx context.Context, followerID, followingID string) error {
	if followerID == followingID {
		return &interfaces.HTTPResponse{Code: http.StatusBadRequest, Message: "You cannot follow yourself"}
	}

	// Accounts pending activation are treated as nonexistent.
	var count int64
	err := config.DB.WithContext(ctx).
		Model(&core.User{}).
		Where("id = ? AND status = ?", followingID, true).
		Count(&count).Error
	if err != nil {
		return err
	}
	if count == 0 {
		return &interfaces.HTTPResponse{Code: http.StatusNotFound, Message: "User not found"}
	}

	follow := core.Follow{FollowerID: followerID, FollowingID: followingID}
	return config.DB.WithContext(ctx).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&follow).Error
}

// UnfollowUser removes the follow relation (idempotent).
func UnfollowUser(ctx context.Context, followerID, followingID string) error {
	return config.DB.WithContext(ctx).
		Where("follower_id = ? AND following_id = ?", followerID, followingID).
		Delete(&core.Follow{}).Error
}

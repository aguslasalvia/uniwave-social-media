package models

import (
	"context"
	"errors"
	"time"

	"uniwave/internal/config"
	"uniwave/internal/core"
	"uniwave/internal/dto"
	"uniwave/internal/interfaces"

	"gorm.io/gorm"
)

// CreateUser inserts a new user. The UUID is generated in the BeforeCreate hook.
func CreateUser(ctx context.Context, user *core.User) error {
	return config.DB.WithContext(ctx).Create(user).Error
}

// ActivateUser marks the account as activated (status = true).
func ActivateUser(ctx context.Context, userID string) error {
	res := config.DB.WithContext(ctx).
		Model(&core.User{}).
		Where("id = ?", userID).
		Update("status", true)

	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return errors.New("user not found")
	}
	return nil
}

// activationResendCooldown is the minimum time between two activation resends
// to the same account.
const activationResendCooldown = time.Minute

// ClaimActivationResend returns the pending user the activation email must be
// resent to, or nil if there is nothing to send: unknown email, account already
// activated, or cooldown still running. The check and the timestamp are a single
// UPDATE, so simultaneous requests cannot send more than one email.
func ClaimActivationResend(ctx context.Context, email string) (*core.User, error) {
	now := time.Now()
	res := config.DB.WithContext(ctx).
		Model(&core.User{}).
		Where("email = ? AND status = ?", email, false).
		Where("(activation_resent_at IS NULL OR activation_resent_at < ?)", now.Add(-activationResendCooldown)).
		Update("activation_resent_at", now)

	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, nil
	}
	return FindUserByEmail(ctx, email)
}

// ConfirmEmailChange sets the new email, as long as the account still has the
// address it had when the change was requested.
func ConfirmEmailChange(ctx context.Context, userID, from, to string) error {
	res := config.DB.WithContext(ctx).
		Model(&core.User{}).
		Where("id = ? AND email = ?", userID, from).
		Update("email", to)

	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return errors.New("email change no longer valid")
	}
	return nil
}

// Login looks up an activated user by email, preloading the university so the
// name and theme can be returned without extra queries.
func Login(ctx context.Context, email string) (*core.User, error) {
	var user core.User
	err := config.DB.WithContext(ctx).
		Preload("University").
		Where("email = ? AND status = ?", email, true).
		First(&user).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("user not found or not activated")
		}
		return nil, err
	}
	return &user, nil
}

// FindUserByID returns a user by ID with the university preloaded.
func FindUserByID(ctx context.Context, userID string) (*core.User, error) {
	var user core.User
	err := config.DB.WithContext(ctx).
		Preload("University").
		First(&user, "id = ?", userID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("user not found")
		}
		return nil, err
	}
	return &user, nil
}

// FindActiveUser returns a user by ID with the university preloaded. Accounts
// pending activation are treated as nonexistent.
func FindActiveUser(ctx context.Context, userID string) (*core.User, error) {
	var user core.User
	err := config.DB.WithContext(ctx).
		Preload("University").
		First(&user, "id = ? AND status = ?", userID, true).Error

	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, &interfaces.HTTPResponse{Code: 404, Message: "User not found"}
	}
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetUserProfile returns a user's public profile as seen by the current user.
func GetUserProfile(ctx context.Context, userID, currentUserID string) (*dto.UserProfileDTO, error) {
	user, err := FindActiveUser(ctx, userID)
	if err != nil {
		return nil, err
	}

	profile := dto.UserProfileDTO{
		ID:       user.ID,
		Username: user.Username,
		FullName: user.FullName,
		Career:   user.Career,
		Avatar:   user.Avatar,
	}
	if user.University != nil {
		profile.University = user.University.Name
	}

	db := config.DB.WithContext(ctx)
	if err := db.Model(&core.Post{}).Scopes(visibleTo(currentUserID)).
		Where("posts.author_id = ?", userID).Count(&profile.Posts).Error; err != nil {
		return nil, err
	}
	if err := db.Model(&core.Follow{}).Where("following_id = ?", userID).Count(&profile.Followers).Error; err != nil {
		return nil, err
	}
	if err := db.Model(&core.Follow{}).Where("follower_id = ?", userID).Count(&profile.Following).Error; err != nil {
		return nil, err
	}

	// At most two rows: one per direction.
	var follows []core.Follow
	if err := db.Where("(follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)",
		currentUserID, userID, userID, currentUserID).Find(&follows).Error; err != nil {
		return nil, err
	}
	for _, follow := range follows {
		if follow.FollowerID == currentUserID {
			profile.FollowedByMe = true
		} else {
			profile.FollowsMe = true
		}
	}
	profile.IsFriend = profile.FollowedByMe && profile.FollowsMe

	return &profile, nil
}

// FindUserByEmail returns a user by email (regardless of activation status).
func FindUserByEmail(ctx context.Context, email string) (*core.User, error) {
	var user core.User
	err := config.DB.WithContext(ctx).
		Where("email = ?", email).
		First(&user).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("user not found")
		}
		return nil, err
	}
	return &user, nil
}

// UpdateUser saves the user's changes. The University association is omitted so
// the universities table is not touched when updating the profile.
func UpdateUser(ctx context.Context, user *core.User) error {
	return config.DB.WithContext(ctx).Omit("University").Save(user).Error
}

// VerifyPassword checks that the given password matches the user's.
func VerifyPassword(ctx context.Context, userID string, password string) (bool, error) {
	user, err := FindUserByID(ctx, userID)
	if err != nil {
		return false, err
	}
	return user.CheckPassword(password), nil
}

// GetUserStats returns the post, follower and following counts.
func GetUserStats(ctx context.Context, userID string) (map[string]int, error) {
	db := config.DB.WithContext(ctx)

	var posts, followers, following int64
	db.Model(&core.Post{}).Where("author_id = ?", userID).Count(&posts)
	db.Model(&core.Follow{}).Where("following_id = ?", userID).Count(&followers)
	db.Model(&core.Follow{}).Where("follower_id = ?", userID).Count(&following)

	return map[string]int{
		"posts":     int(posts),
		"followers": int(followers),
		"following": int(following),
	}, nil
}

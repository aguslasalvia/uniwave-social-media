package dto

import "time"

type LoginDTO struct {
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type UserResponseDTO struct {
	ID          string    `json:"id"`
	FullName    string    `json:"fullName"`
	Username    string    `json:"username"`
	Email       string    `json:"email"`
	Phone       string    `json:"phone"`
	DateOfBirth time.Time `json:"dateOfBirth"`
	University  string    `json:"university"`
	Career      string    `json:"career"`
	Avatar      string    `json:"avatar"`
}

type UserCreateDTO struct {
	FullName    string    `json:"fullName" binding:"required"`
	Username    string    `json:"username" binding:"required"`
	Email       string    `json:"email" binding:"required,email"`
	Phone       string    `json:"phone" binding:"required"`
	DateOfBirth time.Time `json:"dateOfBirth" binding:"required"`
	University  string    `json:"university" binding:"required"`
	Career      string    `json:"career" binding:"required"`
	Password    string    `json:"password" binding:"required"`
}

type UserUpdateDTO struct {
	ID          *string    `json:"id"`
	FullName    *string    `json:"fullName"`
	Username    *string    `json:"username"`
	Email       *string    `json:"email" binding:"omitempty,email"`
	Phone       *string    `json:"phone"`
	DateOfBirth *time.Time `json:"dateOfBirth"`
	University  *string    `json:"university"`
	Career      *string    `json:"career"`
	Password    *string    `json:"password"`
	OldPassword *string    `json:"oldPassword"`
}

// UserQueryDTO identifies a user in the query string.
type UserQueryDTO struct {
	ID string `form:"id" binding:"required,uuid"`
}

// UserProfileDTO is what any user can see of another one. It must not include
// private data such as the email, phone or date of birth.
type UserProfileDTO struct {
	ID           string `json:"id"`
	Username     string `json:"username"`
	FullName     string `json:"fullName"`
	University   string `json:"university"`
	Career       string `json:"career"`
	Avatar       string `json:"avatar"`
	Posts        int64  `json:"posts"` // only the ones the current user can see
	Followers    int64  `json:"followers"`
	Following    int64  `json:"following"`
	FollowedByMe bool   `json:"followedByMe"`
	FollowsMe    bool   `json:"followsMe"`
	IsFriend     bool   `json:"isFriend"` // both follow each other
}

// UserSummaryDTO is a user in a list of people. Like the profile, it must not
// include private data.
type UserSummaryDTO struct {
	ID           string `json:"id"`
	Username     string `json:"username"`
	FullName     string `json:"fullName"`
	University   string `json:"university"`
	Career       string `json:"career"`
	Avatar       string `json:"avatar"`
	FollowedByMe bool   `json:"followedByMe"`
	FollowsMe    bool   `json:"followsMe"`
}

// FollowDTO identifies the user to follow or unfollow.
type FollowDTO struct {
	UserID string `json:"user_id" binding:"required,uuid"`
}

type UserInfoPostDTO struct {
	ID       string `json:"id"`
	Username string `json:"username"`
}

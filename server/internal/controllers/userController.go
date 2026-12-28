package controllers

import (
	"context"
	"log"
	"net/http"
	"strings"
	"time"
	"uniwave/internal/core"
	"uniwave/internal/dto"
	"uniwave/internal/models"
	"uniwave/internal/services"
	"uniwave/internal/utils"

	"github.com/gin-gonic/gin"
)

// emailChangeLimiter limits the confirmation emails each user can request.
var emailChangeLimiter = utils.NewAttemptLimiter(3, time.Hour)

type UserController struct{}

func NewUserController() *UserController {
	return &UserController{}
}

func (uc *UserController) Update(c *gin.Context) {
	var userUpdateDTO dto.UserUpdateDTO
	if err := c.ShouldBindJSON(&userUpdateDTO); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	// The target user is always the authenticated user, never a value from the
	// request body, to prevent users from editing other accounts.
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	user, err := models.FindUserByID(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	if userUpdateDTO.FullName != nil {
		user.FullName = *userUpdateDTO.FullName
	}
	if userUpdateDTO.Username != nil {
		user.Username = *userUpdateDTO.Username
	}
	// The email is not changed here: the new address has to confirm it first.
	pendingEmail := ""
	if userUpdateDTO.Email != nil && *userUpdateDTO.Email != user.Email {
		pendingEmail = *userUpdateDTO.Email
		if !utils.IsUniversityEmail(pendingEmail) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "A university email (.edu.uy) is required"})
			return
		}
		if _, err := models.FindUserByEmail(c.Request.Context(), pendingEmail); err == nil {
			c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
			return
		}
	}
	if userUpdateDTO.Phone != nil {
		user.Phone = *userUpdateDTO.Phone
	}
	if userUpdateDTO.DateOfBirth != nil {
		user.DateOfBirth = *userUpdateDTO.DateOfBirth
	}
	if userUpdateDTO.University != nil {
		// The client sends the university name; resolve it to the ID (FK).
		uni, err := models.FindUniversityByName(c.Request.Context(), *userUpdateDTO.University)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Unknown university"})
			return
		}
		user.UniversityID = uni.ID
		user.University = uni
	}
	if userUpdateDTO.Career != nil {
		user.Career = *userUpdateDTO.Career
	}
	if userUpdateDTO.Password != nil {

		if userUpdateDTO.OldPassword == nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Actual password required"})
			return
		}

		verification, err := models.VerifyPassword(c.Request.Context(), userID, *userUpdateDTO.OldPassword)
		if err != nil || !verification {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Incorrect actual password"})
			return
		}

		if !utils.IsValidPassword(*userUpdateDTO.Password) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Password must be 8 to 72 characters long"})
			return
		}

		hashed, err := utils.HashPassword(*userUpdateDTO.Password)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
			return
		}
		user.Password = hashed

	}

	// Sent before saving, so that if it fails nothing was changed.
	if pendingEmail != "" {
		if ok, wait := emailChangeLimiter.Allow(user.ID); !ok {
			tooManyAttempts(c, wait)
			return
		}
		if err := sendEmailChangeEmail(user, pendingEmail); err != nil {
			log.Printf("could not send email change confirmation to user %s: %v", user.ID, err)
			c.JSON(http.StatusBadGateway, gin.H{"error": "Confirmation email could not be sent"})
			return
		}
	}

	if err := models.UpdateUser(c.Request.Context(), user); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not update user"})
		return
	}

	response := gin.H{"message": "User updated successfully", "user": dto.ToUserDTO(*user)}
	if pendingEmail != "" {
		response["pendingEmail"] = pendingEmail
	}
	if userUpdateDTO.University != nil {
		response["theme"] = user.University.Theme
	}
	c.JSON(http.StatusOK, response)
}

// sendEmailChangeEmail emails the new address a confirmation link, valid for 30 hours.
func sendEmailChangeEmail(user *core.User, newEmail string) error {
	jwt, err := utils.GenerateEmailChangeToken(user.ID, user.Email, newEmail, 30)
	if err != nil {
		return err
	}
	return services.SendEmailChangeEmail(newEmail, services.MailData{
		Name: user.Username,
		JWT:  jwt,
	})
}

func (uc *UserController) Stats(c *gin.Context) {
	userID := c.GetString("user_id")
	stats, err := models.GetUserStats(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not retrieve stats"})
		return
	}
	c.JSON(http.StatusOK, stats)
}

// Profile returns the public profile of any user.
func (uc *UserController) Profile(c *gin.Context) {
	var query dto.UserQueryDTO
	if err := c.ShouldBindQuery(&query); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing or invalid 'id' parameter"})
		return
	}

	profile, err := models.GetUserProfile(c.Request.Context(), query.ID, c.GetString("user_id"))
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, profile)
}

func (uc *UserController) Followers(c *gin.Context) {
	followList(c, models.GetFollowers)
}

func (uc *UserController) Following(c *gin.Context) {
	followList(c, models.GetFollowing)
}

// followList responds with a list of people of the user in the "id" parameter.
func followList(c *gin.Context, list func(ctx context.Context, userID, currentUserID string) ([]dto.UserSummaryDTO, error)) {
	var query dto.UserQueryDTO
	if err := c.ShouldBindQuery(&query); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing or invalid 'id' parameter"})
		return
	}

	users, err := list(c.Request.Context(), query.ID, c.GetString("user_id"))
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, users)
}

// Search finds students by the "q" parameter.
func (uc *UserController) Search(c *gin.Context) {
	search := strings.TrimSpace(c.Query("q"))
	if search == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing 'q' parameter"})
		return
	}

	users, err := models.SearchUsers(c.Request.Context(), search, c.GetString("user_id"))
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, users)
}

// Suggested returns students the current user may want to follow.
func (uc *UserController) Suggested(c *gin.Context) {
	users, err := models.SuggestUsers(c.Request.Context(), c.GetString("user_id"))
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, users)
}

func (uc *UserController) Follow(c *gin.Context) {
	var data dto.FollowDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}

	if handleModelError(c, models.FollowUser(c.Request.Context(), c.GetString("user_id"), data.UserID)) {
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "user followed"})
}

func (uc *UserController) Unfollow(c *gin.Context) {
	var data dto.FollowDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}

	if handleModelError(c, models.UnfollowUser(c.Request.Context(), c.GetString("user_id"), data.UserID)) {
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "user unfollowed"})
}

// UploadAvatar receives a multipart "avatar" (or "image") file, stores it and
// updates the user's avatar URL.
func (uc *UserController) UploadAvatar(c *gin.Context) {
	userID := c.GetString("user_id")

	if _, err := utils.ParseUploadForm(c, utils.MaxAvatarUploadSize); handleModelError(c, err) {
		return
	}

	fileHeader, err := c.FormFile("avatar")
	if err != nil {
		fileHeader, err = c.FormFile("image")
	}
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file provided"})
		return
	}

	url, err := services.UploadAvatar(userID, fileHeader)
	if handleModelError(c, err) {
		return
	}

	user, err := models.FindUserByID(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}
	user.Avatar = url

	if err := models.UpdateUser(c.Request.Context(), user); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not update user"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"avatar": url, "user": dto.ToUserDTO(*user)})
}

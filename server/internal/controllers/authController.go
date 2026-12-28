package controllers

import (
	"log"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
	"uniwave/internal/core"
	"uniwave/internal/dto"
	"uniwave/internal/models"
	"uniwave/internal/services"
	"uniwave/internal/utils"

	"github.com/gin-gonic/gin"
)

// loginLimiter counts login attempts per email and IP: five wrong passwords block
// that pair for up to 15 minutes. The IP is part of the key so that nobody can
// lock someone else out of their account.
var loginLimiter = utils.NewAttemptLimiter(5, 15*time.Minute)

// tooManyAttempts answers 429 with the time left to try again.
func tooManyAttempts(c *gin.Context, wait time.Duration) {
	c.Header("Retry-After", strconv.Itoa(int(math.Ceil(wait.Seconds()))))
	c.JSON(http.StatusTooManyRequests, gin.H{"error": "Too many attempts, try again later"})
}

type AuthController struct{}

func NewAuthController() *AuthController {
	return &AuthController{}
}

func (ac *AuthController) Login(c *gin.Context) {
	var loginDTO dto.LoginDTO
	if err := c.ShouldBindJSON(&loginDTO); err != nil {

		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	limitKey := strings.ToLower(loginDTO.Email) + "|" + c.ClientIP()
	if ok, wait := loginLimiter.Allow(limitKey); !ok {
		tooManyAttempts(c, wait)
		return
	}

	user, err := models.Login(c.Request.Context(), loginDTO.Email)
	if err != nil || !user.CheckPassword(loginDTO.Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	loginLimiter.Reset(limitKey)

	token, err := utils.GenerateToken(user.ID, utils.SessionToken, 30*24) // 30*24 hours = 30 days
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not generate token"})
		return
	}

	// The university is already preloaded by models.Login, so the name and theme
	// come straight from the relation, with no extra queries.
	var theme core.Theme
	if user.University != nil {
		theme = user.University.Theme
	}

	c.JSON(http.StatusOK, gin.H{
		"token": token,
		"user":  dto.ToUserDTO(*user),
		"theme": theme,
	})
}

func (ac *AuthController) Register(c *gin.Context) {

	var registerDTO dto.UserCreateDTO

	if err := c.ShouldBindJSON(&registerDTO); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	if !utils.IsUniversityEmail(registerDTO.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "A university email (.edu.uy) is required"})
		return
	}
	if !utils.IsValidPassword(registerDTO.Password) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Password must be 8 to 72 characters long"})
		return
	}

	verify, err := models.FindUserByEmail(c.Request.Context(), registerDTO.Email)

	if err == nil && verify != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Email already exists"})
		return
	}

	dateOfBirth, err := time.Parse(time.RFC3339, registerDTO.DateOfBirth.Format(time.RFC3339))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid date format"})
		return
	}

	hashedPassword, err := utils.HashPassword(registerDTO.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	user := core.User{
		FullName:     registerDTO.FullName,
		Username:     registerDTO.Username,
		Email:        registerDTO.Email,
		Phone:        registerDTO.Phone,
		DateOfBirth:  dateOfBirth,
		UniversityID: registerDTO.University, // the client sends the university ID
		Career:       registerDTO.Career,
		Password:     hashedPassword,
		Status:       false,
	}

	err = models.CreateUser(c.Request.Context(), &user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}

	// Create default settings for the new user (best-effort).
	if err := models.CreateDefaultSettings(c.Request.Context(), user.ID); err != nil {
		log.Printf("could not create default settings for %s: %v", user.ID, err)
	}

	if err := sendActivationEmail(&user); err != nil {
		// The account exists; surface the email failure so the client can offer
		// to resend the activation email instead of silently succeeding.
		log.Printf("could not send activation email to %s: %v", user.Email, err)
		c.JSON(http.StatusCreated, gin.H{"warning": "account created but activation email could not be sent"})
		return
	}

	c.JSON(http.StatusCreated, nil)
}

// sendActivationEmail emails the user a fresh activation link, valid for 30 hours.
func sendActivationEmail(user *core.User) error {
	jwt, err := utils.GenerateToken(user.ID, utils.ActivationToken, 30)
	if err != nil {
		return err
	}
	return services.SendActivationEmail(user.Email, services.MailData{
		Name: user.Username,
		JWT:  jwt,
	})
}

// ResendActivation sends the activation email again. Unless sending fails, the
// answer is the same whether or not an email was due.
func (ac *AuthController) ResendActivation(c *gin.Context) {
	var resendDTO dto.ResendActivationDTO
	if err := c.ShouldBindJSON(&resendDTO); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	user, err := models.ClaimActivationResend(c.Request.Context(), resendDTO.Email)
	if handleModelError(c, err) {
		return
	}

	if user != nil {
		if err := sendActivationEmail(user); err != nil {
			log.Printf("could not resend activation email to user %s: %v", user.ID, err)
			c.JSON(http.StatusBadGateway, gin.H{"error": "Activation email could not be sent"})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "If the account is pending activation, an email was sent"})
}

// ActivateAccount handles the links sent by email. They all open the same web
// page, so besides activating accounts it also confirms email changes.
func (ac *AuthController) ActivateAccount(c *gin.Context) {
	var activationDTO dto.ActivationDTO
	if err := c.ShouldBindJSON(&activationDTO); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Token"})
		return
	}

	if activationDTO.Jwt == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Token"})
		return
	}

	if change, err := utils.ValidateEmailChangeToken(activationDTO.Jwt); err == nil {
		if err := models.ConfirmEmailChange(c.Request.Context(), change.UserID, change.From, change.To); err != nil {
			log.Printf("could not confirm email change of user %s: %v", change.UserID, err)
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Token"})
			return
		}
		c.JSON(http.StatusOK, nil)
		return
	}

	userID, err := utils.ValidateToken(activationDTO.Jwt, utils.ActivationToken)

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Token"})
		return
	}

	err = models.ActivateUser(c, userID)

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Token"})
		return
	}

	c.JSON(http.StatusOK, nil)
}

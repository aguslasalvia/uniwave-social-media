package utils

import (
	"fmt"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/joho/godotenv"
)

var jwtSecret []byte

func init() {
	// .env is optional: in containerized/production environments the variables
	// are provided directly, so a missing file is not fatal.
	_ = godotenv.Load()

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		panic("JWT_SECRET not set in environment")
	}
	jwtSecret = []byte(secret)
}

// TokenPurpose says what a token can be used for, so that the one sent by email
// cannot be used as a session and vice versa.
type TokenPurpose string

const (
	SessionToken    TokenPurpose = "session"
	ActivationToken TokenPurpose = "activation"
)

// GenerateToken signs a token for the user that expires in the given hours.
func GenerateToken(userID string, purpose TokenPurpose, hours int) (string, error) {
	claims := jwt.MapClaims{
		"user_id": userID,
		"purpose": string(purpose),
		"exp":     time.Now().Add(time.Hour * time.Duration(hours)).Unix(),
		"iat":     time.Now().Unix(),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

// ValidateToken checks the token's signature, expiration and purpose, and returns
// the ID of the user it was issued to.
func ValidateToken(tokenString string, purpose TokenPurpose) (string, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return jwtSecret, nil
	})

	if err != nil {
		return "", err
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok || !token.Valid || claims["purpose"] != string(purpose) {
		return "", fmt.Errorf("invalid token")
	}

	userID, ok := claims["user_id"].(string)
	if !ok || userID == "" {
		return "", fmt.Errorf("invalid token")
	}
	return userID, nil
}

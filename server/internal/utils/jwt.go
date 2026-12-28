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

	emailChangeToken TokenPurpose = "email_change"
)

// GenerateToken signs a token for the user that expires in the given hours.
func GenerateToken(userID string, purpose TokenPurpose, hours int) (string, error) {
	return signToken(jwt.MapClaims{"user_id": userID}, purpose, hours)
}

// EmailChange is the content of the token sent to confirm a new address. It
// carries both addresses so the token only confirms the one it was sent to, and
// stops working once the account's email changes.
type EmailChange struct {
	UserID string
	From   string
	To     string
}

// GenerateEmailChangeToken signs the token that confirms a new email address.
func GenerateEmailChangeToken(userID, from, to string, hours int) (string, error) {
	return signToken(jwt.MapClaims{"user_id": userID, "from": from, "to": to}, emailChangeToken, hours)
}

func signToken(claims jwt.MapClaims, purpose TokenPurpose, hours int) (string, error) {
	claims["purpose"] = string(purpose)
	claims["exp"] = time.Now().Add(time.Hour * time.Duration(hours)).Unix()
	claims["iat"] = time.Now().Unix()

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

// ValidateToken checks the token's signature, expiration and purpose, and returns
// the ID of the user it was issued to.
func ValidateToken(tokenString string, purpose TokenPurpose) (string, error) {
	claims, err := parseToken(tokenString, purpose)
	if err != nil {
		return "", err
	}

	userID, ok := claims["user_id"].(string)
	if !ok || userID == "" {
		return "", fmt.Errorf("invalid token")
	}
	return userID, nil
}

// ValidateEmailChangeToken checks a token issued by GenerateEmailChangeToken.
func ValidateEmailChangeToken(tokenString string) (EmailChange, error) {
	claims, err := parseToken(tokenString, emailChangeToken)
	if err != nil {
		return EmailChange{}, err
	}

	userID, _ := claims["user_id"].(string)
	from, _ := claims["from"].(string)
	to, _ := claims["to"].(string)
	if userID == "" || from == "" || to == "" {
		return EmailChange{}, fmt.Errorf("invalid token")
	}
	return EmailChange{UserID: userID, From: from, To: to}, nil
}

func parseToken(tokenString string, purpose TokenPurpose) (jwt.MapClaims, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return jwtSecret, nil
	})

	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok || !token.Valid || claims["purpose"] != string(purpose) {
		return nil, fmt.Errorf("invalid token")
	}
	return claims, nil
}

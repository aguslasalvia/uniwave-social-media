package utils

import (
	"os"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// Package variables are initialized before init(), which requires JWT_SECRET.
var _ = os.Setenv("JWT_SECRET", "test-secret")

func TestTokenIsOnlyValidForItsPurpose(t *testing.T) {
	purposes := []TokenPurpose{SessionToken, ActivationToken}
	for _, issued := range purposes {
		token, err := GenerateToken("user-1", issued, 1)
		if err != nil {
			t.Fatal(err)
		}
		for _, expected := range purposes {
			userID, err := ValidateToken(token, expected)
			if issued == expected && (err != nil || userID != "user-1") {
				t.Errorf("%s token rejected as %s: %q, %v", issued, expected, userID, err)
			}
			if issued != expected && err == nil {
				t.Errorf("%s token accepted as %s", issued, expected)
			}
		}
	}
}

func TestInvalidTokensAreRejected(t *testing.T) {
	expired, err := GenerateToken("user-1", SessionToken, -1)
	if err != nil {
		t.Fatal(err)
	}
	withoutPurpose, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": "user-1",
		"exp":     time.Now().Add(time.Hour).Unix(),
	}).SignedString(jwtSecret)
	if err != nil {
		t.Fatal(err)
	}

	for name, token := range map[string]string{
		"expired": expired, "without purpose": withoutPurpose, "garbage": "abc",
	} {
		if _, err := ValidateToken(token, SessionToken); err == nil {
			t.Errorf("%s token accepted", name)
		}
	}
}

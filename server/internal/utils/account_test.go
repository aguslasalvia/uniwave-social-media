package utils

import (
	"strings"
	"testing"
	"time"
)

func TestIsValidPassword(t *testing.T) {
	for password, want := range map[string]bool{
		"": false, "1234567": false, "12345678": true,
		strings.Repeat("a", 72): true, strings.Repeat("a", 73): false,
		strings.Repeat("ñ", 37): false, // 74 bytes
	} {
		if got := IsValidPassword(password); got != want {
			t.Errorf("IsValidPassword(%q) = %v", password, got)
		}
		if _, err := HashPassword(password); want && err != nil {
			t.Errorf("valid password %q cannot be hashed: %v", password, err)
		}
	}
}

func TestIsUniversityEmail(t *testing.T) {
	for email, want := range map[string]bool{
		"ana@fing.edu.uy": true, "ana@fi365.ort.edu.uy": true, "Ana@FQ.EDU.UY": true,
		"ana@gmail.com": false, "ana@fakeedu.uy": false, "ana@fing.edu.uy.evil.com": false,
	} {
		if got := IsUniversityEmail(email); got != want {
			t.Errorf("IsUniversityEmail(%q) = %v", email, got)
		}
	}
}

func TestEmailChangeToken(t *testing.T) {
	token, err := GenerateEmailChangeToken("user-1", "old@fq.edu.uy", "new@fq.edu.uy", 1)
	if err != nil {
		t.Fatal(err)
	}
	change, err := ValidateEmailChangeToken(token)
	if err != nil || change != (EmailChange{UserID: "user-1", From: "old@fq.edu.uy", To: "new@fq.edu.uy"}) {
		t.Errorf("got %+v, %v", change, err)
	}
	for _, purpose := range []TokenPurpose{SessionToken, ActivationToken} {
		if _, err := ValidateToken(token, purpose); err == nil {
			t.Errorf("email change token accepted as %s", purpose)
		}
		other, err := GenerateToken("user-1", purpose, 1)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := ValidateEmailChangeToken(other); err == nil {
			t.Errorf("%s token accepted as email change", purpose)
		}
	}
}

func TestAttemptLimiter(t *testing.T) {
	now := time.Now()
	l := NewAttemptLimiter(2, time.Minute)
	l.now = func() time.Time { return now }

	allowed := func(key string) bool { ok, _ := l.Allow(key); return ok }

	if !allowed("a") || !allowed("a") {
		t.Fatal("attempts within the limit rejected")
	}
	if ok, wait := l.Allow("a"); ok || wait != time.Minute {
		t.Errorf("third attempt: %v, wait %v", ok, wait)
	}
	if !allowed("b") {
		t.Error("another key is affected")
	}
	l.Reset("a")
	if !allowed("a") || !allowed("a") || allowed("a") {
		t.Error("reset did not restart the count")
	}
	now = now.Add(time.Minute)
	if !allowed("a") {
		t.Error("still blocked after the window")
	}
	if len(l.attempts) != 1 {
		t.Errorf("expired entries were not dropped: %d", len(l.attempts))
	}
}

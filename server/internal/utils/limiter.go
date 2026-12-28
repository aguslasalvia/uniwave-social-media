package utils

import (
	"sync"
	"time"
)

// AttemptLimiter allows a number of attempts per key within a time window. It
// lives in memory: counters are lost on restart and not shared between instances.
type AttemptLimiter struct {
	max    int
	window time.Duration
	now    func() time.Time

	mu        sync.Mutex
	attempts  map[string]attemptWindow
	lastSweep time.Time
}

type attemptWindow struct {
	count   int
	expires time.Time
}

func NewAttemptLimiter(max int, window time.Duration) *AttemptLimiter {
	return &AttemptLimiter{max: max, window: window, now: time.Now, attempts: map[string]attemptWindow{}}
}

// Allow counts an attempt. When the limit was already reached it returns false
// and how long to wait before trying again.
func (l *AttemptLimiter) Allow(key string) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := l.now()
	l.sweep(now)

	current, ok := l.attempts[key]
	if !ok || !now.Before(current.expires) {
		current = attemptWindow{expires: now.Add(l.window)}
	}
	if current.count >= l.max {
		return false, current.expires.Sub(now)
	}
	current.count++
	l.attempts[key] = current
	return true, 0
}

// Reset forgets the attempts of a key.
func (l *AttemptLimiter) Reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.attempts, key)
}

// sweep drops expired entries once per window so the map does not grow forever.
func (l *AttemptLimiter) sweep(now time.Time) {
	if now.Sub(l.lastSweep) < l.window {
		return
	}
	l.lastSweep = now
	for key, attempt := range l.attempts {
		if !now.Before(attempt.expires) {
			delete(l.attempts, key)
		}
	}
}

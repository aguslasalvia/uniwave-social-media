package core

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Event is an activity organized by a student, visible to everyone.
type Event struct {
	ID          string `gorm:"type:uuid;primaryKey"`
	Title       string `gorm:"not null"`
	Description string `gorm:"type:text"`
	Location    string `gorm:"not null"`
	ImageURL    string
	StartsAt    time.Time `gorm:"index;not null"`
	OrganizerID string    `gorm:"type:uuid;index"`
	Organizer   *User     `gorm:"foreignKey:OrganizerID"`
	CreatedAt   time.Time
	Attendees   []EventAttendee `gorm:"foreignKey:EventID;constraint:OnDelete:CASCADE"`
}

func (e *Event) BeforeCreate(tx *gorm.DB) error {
	if e.ID == "" {
		e.ID = uuid.NewString()
	}
	return nil
}

// EventAttendee represents that a user is going to an event. The composite
// primary key prevents signing up twice.
type EventAttendee struct {
	EventID string `gorm:"type:uuid;primaryKey"`
	UserID  string `gorm:"type:uuid;primaryKey"`
}

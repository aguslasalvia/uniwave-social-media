package dto

import "time"

// EventCreateDTO is the multipart form of a new event. The optional "image" file
// is read separately.
type EventCreateDTO struct {
	Title       string    `form:"title" binding:"required,max=80"`
	Description string    `form:"description" binding:"max=1000"`
	Location    string    `form:"location" binding:"required,max=120"`
	StartsAt    time.Time `form:"startsAt" time_format:"2006-01-02T15:04:05Z07:00" binding:"required"`
}

// EventInteractionDTO identifies the event to attend, leave or delete.
type EventInteractionDTO struct {
	EventID string `json:"event_id" binding:"required,uuid"`
}

// EventResponseDTO represents an event enriched with its organizer, the number
// of attendees and whether the current user is one of them.
type EventResponseDTO struct {
	ID          string    `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Location    string    `json:"location"`
	ImageURL    string    `json:"imageUrl"`
	StartsAt    int64     `json:"startsAt"` // unix seconds
	Organizer   AuthorDTO `json:"organizer"`
	Attendees   int64     `json:"attendees"`
	Attending   bool      `json:"attending"`
}

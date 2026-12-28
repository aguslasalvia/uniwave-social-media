package models

import (
	"context"
	"errors"
	"net/http"
	"time"

	"uniwave/internal/config"
	"uniwave/internal/core"
	"uniwave/internal/dto"
	"uniwave/internal/interfaces"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const upcomingEventsLimit = 50

// CreateEvent creates an event with its organizer as the first attendee.
func CreateEvent(ctx context.Context, event *core.Event) error {
	event.Attendees = []core.EventAttendee{{UserID: event.OrganizerID}}
	return config.DB.WithContext(ctx).Create(event).Error
}

// GetUpcomingEvents returns the next events, soonest first. With a search, only
// the ones that mention it in the title, description or location.
func GetUpcomingEvents(ctx context.Context, search, currentUserID string) ([]dto.EventResponseDTO, error) {
	text := "concat_ws(' ', events.title, events.description, events.location)"
	return upcomingEvents(ctx, matchesSearch(text, search), currentUserID)
}

// GetUserEvents returns the next events the user organizes or is going to.
func GetUserEvents(ctx context.Context, userID string) ([]dto.EventResponseDTO, error) {
	own := func(db *gorm.DB) *gorm.DB {
		return db.Where(`(events.organizer_id = ? OR EXISTS (
			SELECT 1 FROM event_attendees WHERE event_id = events.id AND user_id = ?))`, userID, userID)
	}
	return upcomingEvents(ctx, own, userID)
}

func upcomingEvents(ctx context.Context, filter func(*gorm.DB) *gorm.DB, currentUserID string) ([]dto.EventResponseDTO, error) {
	var events []core.Event
	err := config.DB.WithContext(ctx).
		Scopes(filter).
		Preload("Organizer").
		Preload("Organizer.University").
		Where("events.starts_at > ?", time.Now()).
		Order("events.starts_at, events.id").
		Limit(upcomingEventsLimit).
		Find(&events).Error
	if err != nil {
		return nil, err
	}

	attendance, err := countAttendees(ctx, events, currentUserID)
	if err != nil {
		return nil, err
	}

	result := make([]dto.EventResponseDTO, 0, len(events))
	for _, event := range events {
		result = append(result, dto.EventResponseDTO{
			ID:          event.ID,
			Title:       event.Title,
			Description: event.Description,
			Location:    event.Location,
			ImageURL:    event.ImageURL,
			StartsAt:    event.StartsAt.Unix(),
			Organizer:   authorDTO(event.Organizer),
			Attendees:   attendance[event.ID].Total,
			Attending:   attendance[event.ID].Attending,
		})
	}
	return result, nil
}

type eventAttendance struct {
	EventID   string
	Total     int64
	Attending bool
}

// countAttendees counts the attendees of the events in the database, without
// loading them. Events without any are left out of the map.
func countAttendees(ctx context.Context, events []core.Event, currentUserID string) (map[string]eventAttendance, error) {
	attendance := make(map[string]eventAttendance, len(events))
	if len(events) == 0 {
		return attendance, nil
	}

	eventIDs := make([]string, 0, len(events))
	for _, event := range events {
		eventIDs = append(eventIDs, event.ID)
	}

	var rows []eventAttendance
	err := config.DB.WithContext(ctx).
		Model(&core.EventAttendee{}).
		Select("event_id, COUNT(*) AS total, BOOL_OR(user_id = ?) AS attending", currentUserID).
		Where("event_id IN ?", eventIDs).
		Group("event_id").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		attendance[row.EventID] = row
	}
	return attendance, nil
}

func findEvent(ctx context.Context, eventID string) (*core.Event, error) {
	var event core.Event
	err := config.DB.WithContext(ctx).First(&event, "id = ?", eventID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, &interfaces.HTTPResponse{Code: http.StatusNotFound, Message: "Event not found"}
	}
	if err != nil {
		return nil, err
	}
	return &event, nil
}

// AttendEvent signs the user up for an event that has not started. It is
// idempotent: if they were already going, it does nothing.
func AttendEvent(ctx context.Context, eventID, userID string) error {
	event, err := findEvent(ctx, eventID)
	if err != nil {
		return err
	}
	if !event.StartsAt.After(time.Now()) {
		return &interfaces.HTTPResponse{Code: http.StatusConflict, Message: "The event has already started"}
	}

	attendee := core.EventAttendee{EventID: eventID, UserID: userID}
	return config.DB.WithContext(ctx).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&attendee).Error
}

// LeaveEvent removes the user from the attendees (idempotent).
func LeaveEvent(ctx context.Context, eventID, userID string) error {
	return config.DB.WithContext(ctx).
		Where("event_id = ? AND user_id = ?", eventID, userID).
		Delete(&core.EventAttendee{}).Error
}

// DeleteEvent removes an event if it belongs to the user. Its attendees are
// removed via the foreign key cascade.
func DeleteEvent(ctx context.Context, eventID, userID string) error {
	event, err := findEvent(ctx, eventID)
	if err != nil {
		return err
	}
	if event.OrganizerID != userID {
		return &interfaces.HTTPResponse{Code: http.StatusForbidden, Message: "Forbidden Action"}
	}
	return config.DB.WithContext(ctx).Delete(event).Error
}

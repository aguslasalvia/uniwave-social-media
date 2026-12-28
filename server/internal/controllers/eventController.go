package controllers

import (
	"context"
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

type EventController struct{}

func NewEventController() *EventController {
	return &EventController{}
}

// GetUpcoming returns the next events, filtered by the optional "q" parameter.
func (ec *EventController) GetUpcoming(c *gin.Context) {
	events, err := models.GetUpcomingEvents(c.Request.Context(), c.Query("q"), c.GetString("user_id"))
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, events)
}

// GetMine returns the next events the current user organizes or is going to.
func (ec *EventController) GetMine(c *gin.Context) {
	events, err := models.GetUserEvents(c.Request.Context(), c.GetString("user_id"))
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, events)
}

// Create receives a multipart form with an optional "image" file.
func (ec *EventController) Create(c *gin.Context) {
	userID := c.GetString("user_id")

	form, err := utils.ParseUploadForm(c, utils.MaxEventUploadSize)
	if handleModelError(c, err) {
		return
	}

	var data dto.EventCreateDTO
	if err := c.ShouldBind(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
		return
	}

	event := core.Event{
		Title:       strings.TrimSpace(data.Title),
		Description: strings.TrimSpace(data.Description),
		Location:    strings.TrimSpace(data.Location),
		StartsAt:    data.StartsAt,
		OrganizerID: userID,
	}
	if event.Title == "" || event.Location == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Title and location are required"})
		return
	}
	if !event.StartsAt.After(time.Now()) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "The event must be in the future"})
		return
	}

	if files := form.File["image"]; len(files) > 0 {
		event.ImageURL, err = services.UploadEventImage(userID, files[0])
		if handleModelError(c, err) {
			return
		}
	}

	if handleModelError(c, models.CreateEvent(c.Request.Context(), &event)) {
		return
	}
	c.JSON(http.StatusCreated, gin.H{"id": event.ID})
}

func (ec *EventController) Attend(c *gin.Context) {
	eventAction(c, models.AttendEvent, "attending event")
}

func (ec *EventController) Leave(c *gin.Context) {
	eventAction(c, models.LeaveEvent, "event left")
}

func (ec *EventController) Delete(c *gin.Context) {
	eventAction(c, models.DeleteEvent, "event deleted")
}

// eventAction runs an action of the current user on the event in the body.
func eventAction(c *gin.Context, action func(ctx context.Context, eventID, userID string) error, message string) {
	var data dto.EventInteractionDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}

	if handleModelError(c, action(c.Request.Context(), data.EventID, c.GetString("user_id"))) {
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": message})
}

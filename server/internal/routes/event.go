package routes

import (
	"uniwave/internal/controllers"
	"uniwave/internal/middlewares"

	"github.com/gin-gonic/gin"
)

func EventRouter(router *gin.Engine) {
	eventController := controllers.NewEventController()
	events := router.Group("/events")
	events.Use(middlewares.TokenMiddleware())
	{
		events.GET("/upcoming", eventController.GetUpcoming)
		events.GET("/mine", eventController.GetMine)
		events.POST("/create", eventController.Create)
		events.POST("/attend", eventController.Attend)
		events.DELETE("/leave", eventController.Leave)
		events.DELETE("/delete", eventController.Delete)
	}
}

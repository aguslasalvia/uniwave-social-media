package routes

import (
	"uniwave/internal/controllers"
	"uniwave/internal/middlewares"

	"github.com/gin-gonic/gin"
)

func UserRouter(router *gin.Engine) {
	userController := controllers.NewUserController()
	user := router.Group("/user")
	user.Use(middlewares.TokenMiddleware())
	{
		user.PATCH("/update", userController.Update)
		user.GET("/stats", userController.Stats)
		user.GET("/profile", userController.Profile)
		user.GET("/followers", userController.Followers)
		user.GET("/following", userController.Following)
		user.GET("/search", userController.Search)
		user.GET("/suggested", userController.Suggested)
		user.POST("/avatar", userController.UploadAvatar)
		user.POST("/follow", userController.Follow)
		user.DELETE("/unfollow", userController.Unfollow)
	}
}

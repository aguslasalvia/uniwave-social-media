package routes

import (
	"log"
	"os"
	"strings"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func SetupRoutes() *gin.Engine {

	r := gin.Default()

	// Only the listed proxies may set the client IP (X-Forwarded-For). Otherwise
	// anyone could forge it to get around the login attempt limit.
	var proxies []string
	if value := os.Getenv("TRUSTED_PROXIES"); value != "" {
		proxies = strings.Split(value, ",")
	}
	if err := r.SetTrustedProxies(proxies); err != nil {
		log.Fatal("Invalid TRUSTED_PROXIES: ", err)
	}

	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{"*"},
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders: []string{"Content-Type", "Authorization"},
	}))

	AuthRouter(r)
	UserRouter(r)
	SettingsRouter(r)
	UnversitiesRouter(r)
	PostRouter(r)
	CommentRouter(r)
	EventRouter(r)

	return r
}

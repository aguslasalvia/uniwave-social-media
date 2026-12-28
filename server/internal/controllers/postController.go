package controllers

import (
	"log"
	"net/http"
	"strings"
	"uniwave/internal/core"
	"uniwave/internal/dto"
	"uniwave/internal/interfaces"
	"uniwave/internal/models"
	"uniwave/internal/services"
	"uniwave/internal/utils"

	"github.com/gin-gonic/gin"
)

type PostController struct{}

func NewPostController() *PostController {
	return &PostController{}
}

// handleModelError translates an *interfaces.HTTPResponse into a JSON response,
// falling back to a logged, generic 500 for any other error. Returns true if an error was handled.
func handleModelError(c *gin.Context, err error) bool {
	if err == nil {
		return false
	}
	if httpErr, ok := err.(*interfaces.HTTPResponse); ok {
		c.JSON(httpErr.Code, gin.H{"error": httpErr.Message})
		return true
	}
	log.Printf("%s %s: %v", c.Request.Method, c.FullPath(), err)
	c.JSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
	return true
}

// CreatePost accepts both multipart/form-data (with optional images) and JSON.
func (pc *PostController) CreatePost(c *gin.Context) {
	userID := c.GetString("user_id")

	var post core.Post

	if strings.HasPrefix(c.ContentType(), "multipart/form-data") {
		form, err := utils.ParseUploadForm(c, utils.MaxPostUploadSize)
		if handleModelError(c, err) {
			return
		}

		post.Content = strings.TrimSpace(c.PostForm("content"))
		post.Privacy = c.PostForm("privacy")

		// Check every image before uploading any, so a rejected post leaves no
		// files behind.
		files := append(form.File["image"], form.File["images"]...)
		for _, fh := range files {
			if _, _, err := utils.CheckImage(fh); handleModelError(c, err) {
				return
			}
		}
		for _, fh := range files {
			url, err := services.UploadPostImage(userID, fh)
			if handleModelError(c, err) {
				return
			}
			post.Images = append(post.Images, core.PostImage{URL: url})
		}
	} else {
		if err := c.ShouldBindJSON(&post); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input"})
			return
		}
	}

	if post.Content == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Content is required"})
		return
	}
	if post.Privacy == "" {
		post.Privacy = core.PrivacyPublic
	}
	if !core.IsValidPrivacy(post.Privacy) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid privacy"})
		return
	}

	post.AuthorID = userID

	if err := models.CreatePost(c.Request.Context(), &post); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create post"})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"id": post.ID})
}

func (pc *PostController) DeletePost(c *gin.Context) {
	var post dto.PostInteractionDTO
	if err := c.ShouldBindJSON(&post); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}
	post.UserID = c.GetString("user_id")

	if handleModelError(c, models.DeletePost(c.Request.Context(), post)) {
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "post deleted successfully"})
}

func (pc *PostController) UpdatePost(c *gin.Context) {
	var data dto.PostUpdateDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}
	if data.Privacy != nil && !core.IsValidPrivacy(*data.Privacy) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid privacy"})
		return
	}
	userID := c.GetString("user_id")

	if handleModelError(c, models.UpdatePost(c.Request.Context(), userID, data)) {
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "post updated successfully"})
}

func (pc *PostController) LikePost(c *gin.Context) {
	var data dto.PostInteractionDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}
	userID := c.GetString("user_id")

	if handleModelError(c, models.LikePost(c.Request.Context(), data.PostID, userID)) {
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "post liked"})
}

func (pc *PostController) UnlikePost(c *gin.Context) {
	var data dto.PostInteractionDTO
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid Request"})
		return
	}
	userID := c.GetString("user_id")

	if err := models.UnlikePost(c.Request.Context(), data.PostID, userID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not unlike post"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "post unliked"})
}

// beforeCursor reads the optional "before" parameter. If it is invalid it answers
// 400 and returns false.
func beforeCursor(c *gin.Context) (*utils.PostCursor, bool) {
	value := c.Query("before")
	if value == "" {
		return nil, true
	}
	cursor, err := utils.ParsePostCursor(value)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid 'before' parameter"})
		return nil, false
	}
	return &cursor, true
}

func (pc *PostController) GetLatestPost(c *gin.Context) {
	userID := c.GetString("user_id")
	before, ok := beforeCursor(c)
	if !ok {
		return
	}

	posts, err := models.GetLatestPosts(c.Request.Context(), userID, before)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not retrieve any posts"})
		return
	}

	c.JSON(http.StatusOK, posts)
}

// GetUserPosts returns a page of the latest posts of one user.
func (pc *PostController) GetUserPosts(c *gin.Context) {
	var query dto.UserQueryDTO
	if err := c.ShouldBindQuery(&query); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Missing or invalid 'id' parameter"})
		return
	}

	before, ok := beforeCursor(c)
	if !ok {
		return
	}

	posts, err := models.GetUserPosts(c.Request.Context(), query.ID, c.GetString("user_id"), before)
	if handleModelError(c, err) {
		return
	}
	c.JSON(http.StatusOK, posts)
}

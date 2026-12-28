package models

import (
	"context"

	"uniwave/internal/config"
	"uniwave/internal/core"
	"uniwave/internal/dto"
	"uniwave/internal/interfaces"
	"uniwave/internal/utils"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// postsPageSize is how many posts a page has. A shorter page is the last one.
const postsPageSize = 20

// visibleTo limits a posts query to the ones the user is allowed to see.
func visibleTo(userID string) func(*gorm.DB) *gorm.DB {
	return func(db *gorm.DB) *gorm.DB {
		return db.Where(`(posts.privacy = ? OR posts.author_id = ? OR (posts.privacy = ?
			AND EXISTS (SELECT 1 FROM follows WHERE follower_id = ? AND following_id = posts.author_id)
			AND EXISTS (SELECT 1 FROM follows WHERE follower_id = posts.author_id AND following_id = ?)))`,
			core.PrivacyPublic, userID, core.PrivacyFriends, userID, userID)
	}
}

// ensurePostVisible returns a 404 both when the post does not exist and when the
// user may not see it, so hidden posts are not revealed.
func ensurePostVisible(ctx context.Context, postID, userID string) error {
	var count int64
	err := config.DB.WithContext(ctx).
		Model(&core.Post{}).
		Scopes(visibleTo(userID)).
		Where("posts.id = ?", postID).
		Count(&count).Error
	if err != nil {
		return err
	}
	if count == 0 {
		return &interfaces.HTTPResponse{Code: 404, Message: "Post not found"}
	}
	return nil
}

// CreatePost creates a post together with its images (if any) in one operation.
func CreatePost(ctx context.Context, post *core.Post) error {
	return config.DB.WithContext(ctx).Create(post).Error
}

// DeletePost removes a post if it belongs to the user. Images, likes and
// comments are removed via the foreign key cascade.
func DeletePost(ctx context.Context, postData dto.PostInteractionDTO) error {
	var post core.Post
	err := config.DB.WithContext(ctx).First(&post, "id = ?", postData.PostID).Error
	if err != nil {
		return &interfaces.HTTPResponse{Code: 404, Message: "Post not found"}
	}

	if post.AuthorID != postData.UserID {
		return &interfaces.HTTPResponse{Code: 403, Message: "Forbidden Action"}
	}

	if err := config.DB.WithContext(ctx).Delete(&core.Post{}, "id = ?", post.ID).Error; err != nil {
		return &interfaces.HTTPResponse{Code: 400, Message: "Unable to Delete this resource"}
	}
	return nil
}

// UpdatePost updates the content and/or privacy of a post owned by the user.
func UpdatePost(ctx context.Context, userID string, data dto.PostUpdateDTO) error {
	var post core.Post
	err := config.DB.WithContext(ctx).First(&post, "id = ?", data.PostID).Error
	if err != nil {
		return &interfaces.HTTPResponse{Code: 404, Message: "Post not found"}
	}

	if post.AuthorID != userID {
		return &interfaces.HTTPResponse{Code: 403, Message: "Forbidden Action"}
	}

	updates := map[string]any{}
	if data.Content != nil {
		updates["content"] = *data.Content
	}
	if data.Privacy != nil {
		updates["privacy"] = *data.Privacy
	}
	if len(updates) == 0 {
		return nil
	}

	if err := config.DB.WithContext(ctx).Model(&post).Updates(updates).Error; err != nil {
		return &interfaces.HTTPResponse{Code: 400, Message: "Unable to update this resource"}
	}
	return nil
}

// LikePost adds a like. It is idempotent: if it already exists, it does nothing.
func LikePost(ctx context.Context, postID, userID string) error {
	if err := ensurePostVisible(ctx, postID, userID); err != nil {
		return err
	}

	like := core.Like{PostID: postID, UserID: userID}
	return config.DB.WithContext(ctx).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&like).Error
}

// UnlikePost removes the user's like on the post (idempotent).
func UnlikePost(ctx context.Context, postID, userID string) error {
	return config.DB.WithContext(ctx).
		Where("post_id = ? AND user_id = ?", postID, userID).
		Delete(&core.Like{}).Error
}

// GetLatestPosts returns a page of the most recent posts the user can see.
func GetLatestPosts(ctx context.Context, currentUserID string, before *utils.PostCursor) ([]dto.PostResponseDTO, error) {
	return latestPosts(ctx, config.DB.WithContext(ctx), currentUserID, before)
}

// GetUserPosts returns a page of the author's most recent posts the current user
// can see.
func GetUserPosts(ctx context.Context, authorID, currentUserID string, before *utils.PostCursor) ([]dto.PostResponseDTO, error) {
	if _, err := FindActiveUser(ctx, authorID); err != nil {
		return nil, err
	}
	query := config.DB.WithContext(ctx).Where("posts.author_id = ?", authorID)
	return latestPosts(ctx, query, currentUserID, before)
}

// latestPosts runs the query limited to what the user can see and enriches each
// post: author, images, the current user's like state and the like and comment
// counts. Only posts older than the before cursor are returned, if there is one.
func latestPosts(ctx context.Context, query *gorm.DB, currentUserID string, before *utils.PostCursor) ([]dto.PostResponseDTO, error) {
	if before != nil {
		query = query.Where("(posts.created_at, posts.id) < (?, ?)", before.CreatedAt, before.ID)
	}

	var posts []core.Post
	err := query.
		Scopes(visibleTo(currentUserID)).
		Preload("Author").
		Preload("Author.University").
		Preload("Images").
		Order("posts.created_at desc, posts.id desc").
		Limit(postsPageSize).
		Find(&posts).Error
	if err != nil {
		return nil, err
	}

	postIDs := make([]string, 0, len(posts))
	for _, post := range posts {
		postIDs = append(postIDs, post.ID)
	}
	counts, err := countInteractions(ctx, postIDs, currentUserID)
	if err != nil {
		return nil, err
	}

	result := make([]dto.PostResponseDTO, 0, len(posts))
	for _, post := range posts {
		images := make([]string, 0, len(post.Images))
		for _, img := range post.Images {
			images = append(images, img.URL)
		}

		result = append(result, dto.PostResponseDTO{
			ID:            post.ID,
			Content:       post.Content,
			ImageURL:      images,
			CreatedAt:     post.CreatedAt.Unix(),
			Privacy:       post.Privacy,
			Author:        authorDTO(post.Author),
			LikesCount:    counts[post.ID].Likes,
			LikedByMe:     counts[post.ID].LikedByMe,
			CommentsCount: counts[post.ID].Comments,
			Cursor:        utils.PostCursor{CreatedAt: post.CreatedAt, ID: post.ID}.String(),
		})
	}

	return result, nil
}

type postCounts struct {
	Likes     int64
	LikedByMe bool
	Comments  int64
}

// countInteractions counts the likes and comments of the posts in the database,
// without loading them. Posts without any are left out of the map.
func countInteractions(ctx context.Context, postIDs []string, currentUserID string) (map[string]postCounts, error) {
	counts := make(map[string]postCounts, len(postIDs))
	if len(postIDs) == 0 {
		return counts, nil
	}
	db := config.DB.WithContext(ctx)

	var likes []struct {
		PostID    string
		Total     int64
		LikedByMe bool
	}
	err := db.Model(&core.Like{}).
		Select("post_id, COUNT(*) AS total, BOOL_OR(user_id = ?) AS liked_by_me", currentUserID).
		Where("post_id IN ?", postIDs).
		Group("post_id").
		Scan(&likes).Error
	if err != nil {
		return nil, err
	}
	for _, row := range likes {
		counts[row.PostID] = postCounts{Likes: row.Total, LikedByMe: row.LikedByMe}
	}

	var comments []struct {
		PostID string
		Total  int64
	}
	err = db.Model(&core.Comment{}).
		Select("post_id, COUNT(*) AS total").
		Where("post_id IN ?", postIDs).
		Group("post_id").
		Scan(&comments).Error
	if err != nil {
		return nil, err
	}
	for _, row := range comments {
		count := counts[row.PostID]
		count.Comments = row.Total
		counts[row.PostID] = count
	}

	return counts, nil
}

// authorDTO builds the public author info from the preloaded user.
func authorDTO(user *core.User) dto.AuthorDTO {
	if user == nil {
		return dto.AuthorDTO{Username: "usuario", FullName: "Usuario"}
	}

	author := dto.AuthorDTO{
		ID:       user.ID,
		Username: user.Username,
		FullName: user.FullName,
		Avatar:   user.Avatar,
	}
	if user.University != nil {
		author.University = user.University.Name
	}
	return author
}

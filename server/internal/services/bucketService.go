package services

import (
	"context"
	"fmt"
	"mime/multipart"
	"os"
	"strings"
	"time"
	"uniwave/internal/config"
	"uniwave/internal/utils"

	"github.com/minio/minio-go/v7"
)

// publicURL builds the externally reachable URL for an uploaded object.
// MINIO_PUBLIC_URL should point to the host the mobile client can reach
// (e.g. http://192.168.1.10:9000). It falls back to MINIO_ENDPOINT.
func publicURL(bucket, objectName string) string {
	base := os.Getenv("MINIO_PUBLIC_URL")
	if base == "" {
		scheme := "http"
		if os.Getenv("MINIO_USE_SSL") == "true" {
			scheme = "https"
		}
		base = fmt.Sprintf("%s://%s", scheme, os.Getenv("MINIO_ENDPOINT"))
	}
	return fmt.Sprintf("%s/%s/%s", strings.TrimRight(base, "/"), bucket, objectName)
}

// uploadImage validates an image, streams it to the given bucket and returns its
// public URL. The extension is added to objectName based on the actual content.
func uploadImage(bucket, objectName string, fileHeader *multipart.FileHeader) (string, error) {
	contentType, ext, err := utils.CheckImage(fileHeader)
	if err != nil {
		return "", err
	}
	objectName += ext

	file, err := fileHeader.Open()
	if err != nil {
		return "", err
	}
	defer file.Close()

	_, err = config.MinioClient.PutObject(
		context.Background(),
		bucket,
		objectName,
		file,
		fileHeader.Size,
		minio.PutObjectOptions{ContentType: contentType},
	)
	if err != nil {
		return "", err
	}

	return publicURL(bucket, objectName), nil
}

// UploadAvatar uploads a user's avatar and returns its public URL.
func UploadAvatar(userID string, fileHeader *multipart.FileHeader) (string, error) {
	return uploadImage(config.AvatarsBucket, userID+"/avatar", fileHeader)
}

// UploadPostImage uploads an image attached to a post and returns its public URL.
func UploadPostImage(userID string, fileHeader *multipart.FileHeader) (string, error) {
	objectName := fmt.Sprintf("%s/%d", userID, time.Now().UnixNano())
	return uploadImage(config.PostsBucket, objectName, fileHeader)
}

// UploadEventImage uploads an event's image and returns its public URL.
func UploadEventImage(userID string, fileHeader *multipart.FileHeader) (string, error) {
	objectName := fmt.Sprintf("%s/%d", userID, time.Now().UnixNano())
	return uploadImage(config.EventsBucket, objectName, fileHeader)
}

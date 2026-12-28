package dto

type ActivationDTO struct {
	Jwt string
}

type ResendActivationDTO struct {
	Email string `json:"email" binding:"required,email"`
}

package services

import (
	"bytes"
	"html/template"
	"log"
	"os"
	"path/filepath"

	"gopkg.in/mail.v2"
)

// MailData fills the email templates.
type MailData struct {
	Name string
	JWT  string
}

// activationTemplatePath is configurable (handy for Docker) with a sensible default.
func activationTemplatePath() string {
	if path := os.Getenv("ACTIVATION_TEMPLATE_PATH"); path != "" {
		return path
	}
	return "internal/templates/activation.html"
}

func SendActivationEmail(to string, data MailData) error {
	return sendEmail(to, "Activa tu cuenta en UniWave", activationTemplatePath(), data)
}

// SendEmailChangeEmail asks the new address to confirm the change. Its template
// lives next to the activation one.
func SendEmailChangeEmail(to string, data MailData) error {
	templatePath := filepath.Join(filepath.Dir(activationTemplatePath()), "email_change.html")
	return sendEmail(to, "Confirmá tu nuevo correo en UniWave", templatePath, data)
}

// sendEmail reads the template at runtime so it can be edited without rebuilding.
func sendEmail(to, subject, templatePath string, data MailData) error {
	t, err := template.ParseFiles(templatePath)
	if err != nil {
		return err
	}

	var body bytes.Buffer
	if err := t.Execute(&body, data); err != nil {
		return err
	}

	mailUsername := os.Getenv("MAIL_USERNAME")
	mailAppPassword := os.Getenv("MAIL_APP_PASSWORD")

	m := mail.NewMessage()
	m.SetHeader("From", mailUsername)
	m.SetHeader("To", to)
	m.SetHeader("Subject", subject)
	m.SetBody("text/html", body.String())

	// 4. Configurar SMTP
	d := mail.NewDialer("smtp.gmail.com", 587, mailUsername, mailAppPassword)
	d.StartTLSPolicy = mail.MandatoryStartTLS
	// 5. Enviar
	if err := d.DialAndSend(m); err != nil {
		return err
	}

	log.Println("Mail sended to: ", to)
	return nil

}

// Same rules the backend applies (server/internal/utils/account.go).

export const isUniversityEmail = (email: string) =>
  email.trim().toLowerCase().endsWith(".edu.uy");

// The upper limit is in bytes: accents and emojis take more than one.
export const isValidPassword = (password: string) =>
  password.length >= 8 && new TextEncoder().encode(password).length <= 72;

export const UNIVERSITY_EMAIL_ERROR =
  "Usá tu correo universitario (terminado en .edu.uy)";
export const DATE_ERROR = "Escribí tu fecha de nacimiento como DD/MM/AAAA";
export const PASSWORD_ERROR =
  "La contraseña debe tener entre 8 y 72 caracteres";

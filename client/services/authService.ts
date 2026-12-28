import { applyThemedColors } from "@/constants/Colors";
import { RegisterForm, UserLoginForm, UserProfile } from "@/core/User";
import { setUserProfile } from "@/hooks/useUserProfile";
import { storage } from "@/utils/storage";
import { router } from "expo-router";
import api from "@/utils/api";
import { getErrorMessage } from "@/utils/errors";
import { endSession } from "@/utils/session";

export const authService = {
  // onWelcome runs with the university's colors already applied, right before
  // leaving the login screen.
  async login(
    form: UserLoginForm,
    onWelcome: (user: UserProfile) => Promise<void>,
  ) {
    try {
      const response = await api.post("/auth/login", {
        email: form.email,
        password: form.password,
      });

      if (response.data.token) {
        let theme = response.data.theme;
        await storage.setItem("token", response.data.token);
        await storage.setItem("theme", JSON.stringify(response.data.theme));

        applyThemedColors(theme.light, theme.dark);
        await onWelcome(response.data.user);
        // Saving the user is what unmounts the login screen
        await setUserProfile(response.data.user);
        router.replace("/(tabs)/home");
      }
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          {
            401: "Correo o contraseña incorrectos, o cuenta sin activar",
            429: "Demasiados intentos. Probá de nuevo en unos minutos.",
          },
          "Error al iniciar sesión",
        ),
      );
    }
  },

  // Returns whether the activation email could be sent.
  async register(form: RegisterForm): Promise<{ emailSent: boolean }> {
    try {
      const [year, month, day] = form.dateOfBirth.split("-").map(Number);
      const date = new Date(year, month - 1, day);
      const dateOfBirth = date.toISOString();

      const registerData = {
        fullName: form.fullName,
        username: form.username,
        email: form.email,
        phone: form.phone,
        dateOfBirth: dateOfBirth,
        university: form.university,
        career: form.career,
        password: form.password,
      };

      const response = await api.post("/auth/register", registerData);

      return { emailSent: !response.data?.warning };
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          {
            400: "Revisá los datos ingresados",
            409: "Ya existe una cuenta con ese correo",
          },
          "Error al registrar usuario",
        ),
      );
    }
  },

  async resendActivation(email: string) {
    try {
      await api.post("/auth/resend-activation", { email });
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          { 400: "Ingresá un correo válido" },
          "No pudimos mandar el mail. Probá más tarde.",
        ),
      );
    }
  },

  async logout() {
    await endSession();
  },
};

import { Lock, Mail } from "lucide-react-native";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  FormInput,
  Highlight,
  RegisterModal,
  SolidButton,
  Stamp,
  ThemedText,
  WaveBackground,
  WaveMark,
} from "@/components";
import { Fonts } from "@/constants/Design";
import { initialLoginForm, RegisterForm, UserLoginForm } from "@/core/User";
import { useToast } from "@/components/ui/toast";
import { authService } from "@/services/authService";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const [form, setForm] = useState<UserLoginForm>(initialLoginForm);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const colors = useColors();
  const { showToast } = useToast();

  const handleLogin = async () => {
    if (!form.email || !form.password) {
      showToast("Por favor completa todos los campos", "error");
      return;
    }

    try {
      await authService.login(form);
    } catch (error: any) {
      showToast(error.message, "error");
    }
  };

  const handleRegister = async (registerData: RegisterForm) => {
    const { emailSent } = await authService.register(registerData);
    if (emailSent) {
      showToast("Cuenta creada. Te mandamos un mail para activarla.", "success");
    } else {
      showToast(
        "Cuenta creada, pero no pudimos mandar el mail. Pedilo de nuevo desde acá.",
        "info",
      );
    }
  };

  const handleResendActivation = async () => {
    if (!form.email) {
      showToast("Escribí tu correo para reenviarte el mail", "error");
      return;
    }

    try {
      await authService.resendActivation(form.email);
      showToast("Si la cuenta está sin activar, te mandamos el mail", "success");
    } catch (error: any) {
      showToast(error.message, "error");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Signature: ambient waves rolling along the bottom */}
      <WaveBackground color={colors.tint} height={240} />

      <SafeAreaView style={styles.safeArea} edges={["top", "bottom", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Brand */}
            <View style={styles.header}>
              <WaveMark size={72} color={colors.tint} />
              <Stamp style={styles.stamp}>
                Por estudiantes, para estudiantes
              </Stamp>
              <View style={styles.titleRow}>
                <ThemedText style={styles.title}>Uni</ThemedText>
                <Highlight textStyle={[styles.title, { color: colors.text }]}>
                  Wave
                </Highlight>
              </View>
              <ThemedText style={[styles.subtitle, { color: colors.textMuted }]}>
                Conecta con tu comunidad universitaria
              </ThemedText>
            </View>

            {/* Form */}
            <View style={styles.formContainer}>
              <FormInput
                placeholder="Correo universitario"
                value={form.email}
                onChangeText={(value) => setForm({ ...form, email: value })}
                icon={Mail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <FormInput
                placeholder="Contraseña"
                value={form.password}
                onChangeText={(value) => setForm({ ...form, password: value })}
                icon={Lock}
                secureTextEntry={true}
                autoCapitalize="none"
              />

              <SolidButton
                title="Iniciar sesión"
                onPress={handleLogin}
                style={styles.loginButton}
              />

              <View style={styles.registerLinkContainer}>
                <ThemedText
                  style={[styles.registerLinkText, { color: colors.textMuted }]}
                >
                  ¿No tienes una cuenta?{" "}
                </ThemedText>
                <TouchableOpacity onPress={() => setShowRegisterModal(true)}>
                  <ThemedText
                    style={[styles.registerLink, { color: colors.tint }]}
                  >
                    Regístrate
                  </ThemedText>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.resendLink}
                onPress={handleResendActivation}
              >
                <ThemedText
                  style={[styles.registerLinkText, { color: colors.textMuted }]}
                >
                  ¿No te llegó el mail de activación? Reenviar
                </ThemedText>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <RegisterModal
        visible={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onRegister={handleRegister}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  header: {
    alignItems: "center",
    marginBottom: 44,
  },
  stamp: {
    marginTop: 20,
  },
  titleRow: {
    flexDirection: "row",
    marginTop: 14,
    marginBottom: 8,
  },
  title: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1.2,
  },
  subtitle: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  formContainer: {
    gap: 14,
  },
  loginButton: {
    marginTop: 10,
  },
  registerLinkContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 18,
  },
  resendLink: {
    alignItems: "center",
  },
  registerLinkText: {
    fontSize: 14,
  },
  registerLink: {
    fontSize: 14,
    fontWeight: "700",
  },
});

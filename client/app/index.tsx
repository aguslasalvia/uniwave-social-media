import { Lock, Mail } from "lucide-react-native";
import React, { useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  FallingNotes,
  Floating,
  FormInput,
  RegisterModal,
  Reveal,
  SolidButton,
  Stamp,
  Tide,
  tideTitleHeight,
  WaveMark,
} from "@/components";
import { Fonts } from "@/constants/Design";
import {
  initialLoginForm,
  RegisterForm,
  UserLoginForm,
  UserProfile,
} from "@/core/User";
import { useToast } from "@/components/ui/toast";
import { authService } from "@/services/authService";
import { useColors } from "@/hooks/useColors";
import { useKeyboardHeight } from "@/hooks/useKeyboardHeight";
import { useReduceMotion } from "@/hooks/useReduceMotion";

const CREST_ROOM = 92; // water between the crest and the form
const TYPING_RISE = 80;
const WELCOME_DURATION = 1700;

export default function LoginScreen() {
  const [form, setForm] = useState<UserLoginForm>(initialLoginForm);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [typing, setTyping] = useState(false);
  const [formHeight, setFormHeight] = useState(0);
  const [welcomeName, setWelcomeName] = useState("");
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const shakeX = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();
  const colors = useColors();
  const { showToast } = useToast();

  const shakeFields = () => {
    if (reduceMotion) return;
    Animated.sequence(
      [10, -10, 7, -7, 0].map((toValue) =>
        Animated.timing(shakeX, {
          toValue,
          duration: 60,
          useNativeDriver: true,
        }),
      ),
    ).start();
  };

  // The tide covers the screen, already in the university's color.
  const handleWelcome = async (user: UserProfile) => {
    setWelcomeName(user.fullName.split(" ")[0]);
    await new Promise((resolve) => setTimeout(resolve, WELCOME_DURATION));
  };

  const handleLogin = async () => {
    if (loggingIn) return; // Enter can submit again while it loads
    if (!form.email || !form.password) {
      showToast("Por favor completa todos los campos", "error");
      shakeFields();
      return;
    }

    setLoggingIn(true);
    try {
      await authService.login(form, handleWelcome);
    } catch (error: any) {
      showToast(error.message, "error");
      shakeFields();
    } finally {
      setLoggingIn(false);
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

  // Text over the water: the background color reads well on the tint in both
  // color schemes.
  const onWater = { color: colors.background };

  let tideLevel = formHeight && formHeight + CREST_ROOM + keyboardHeight;
  if (typing && !keyboardHeight) tideLevel += TYPING_RISE;

  // The title stands right above the form and always fits on the screen.
  let titleBottom = formHeight + keyboardHeight;
  const skyHeight = height - titleBottom - insets.top;
  const fontSize = Math.min(width * 0.25, 140, skyHeight * 0.45);

  if (welcomeName) {
    tideLevel = height + 120;
    titleBottom = height + 100;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {formHeight > 0 && !keyboardHeight && (
        <View
          style={[
            styles.sky,
            {
              top: insets.top + 16,
              bottom: formHeight + tideTitleHeight(fontSize),
            },
          ]}
        >
          <FallingNotes />
          <Reveal variant="stamp" delay={1500} style={styles.stamp}>
            <Stamp>Por estudiantes, para estudiantes</Stamp>
          </Reveal>
        </View>
      )}

      <Tide
        color={colors.tint}
        level={tideLevel}
        title={formHeight ? { fontSize, bottom: titleBottom } : null}
      >
        <Reveal variant="pop" delay={800} style={styles.buoy}>
          <Floating>
            <WaveMark size={70} color={colors.text} waveColor={colors.tint} />
          </Floating>
        </Reveal>
      </Tide>

      {welcomeName ? (
        <View style={styles.welcome}>
          <Reveal delay={350}>
            <Text
              style={[
                styles.title,
                { fontSize, lineHeight: fontSize },
                onWater,
              ]}
            >
              ¡Hola,{"\n"}
              {welcomeName}!
            </Text>
          </Reveal>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View
              style={[
                styles.form,
                { paddingBottom: Math.max(insets.bottom, 16) + 12 },
              ]}
              onLayout={(event) =>
                setFormHeight(event.nativeEvent.layout.height)
              }
            >
              {/* With the keyboard open only the fields and the button stay */}
              {!keyboardHeight && (
                <Reveal delay={350}>
                  <Text style={[styles.tagline, onWater]}>
                    Conecta con tu comunidad universitaria
                  </Text>
                </Reveal>
              )}

              <Animated.View
                style={[styles.fields, { transform: [{ translateX: shakeX }] }]}
              >
                <Reveal delay={430}>
                  <FormInput
                    placeholder="Correo universitario"
                    value={form.email}
                    onChangeText={(value) => setForm({ ...form, email: value })}
                    icon={Mail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocusChange={setTyping}
                    onSubmitEditing={handleLogin}
                  />
                </Reveal>

                <Reveal delay={510}>
                  <FormInput
                    placeholder="Contraseña"
                    value={form.password}
                    onChangeText={(value) =>
                      setForm({ ...form, password: value })
                    }
                    icon={Lock}
                    secureTextEntry={true}
                    autoCapitalize="none"
                    onFocusChange={setTyping}
                    onSubmitEditing={handleLogin}
                  />
                </Reveal>
              </Animated.View>

              <Reveal delay={590}>
                <SolidButton
                  title="Iniciar sesión"
                  onPress={handleLogin}
                  loading={loggingIn}
                  shadowColor={colors.background}
                />
              </Reveal>

              {!keyboardHeight && (
                <Reveal delay={670} style={styles.links}>
                  <TouchableOpacity onPress={() => setShowRegisterModal(true)}>
                    <Text style={[styles.link, onWater]}>
                      ¿No tienes una cuenta?{" "}
                      <Text style={styles.linkStrong}>Regístrate</Text>
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleResendActivation}>
                    <Text style={[styles.link, onWater]}>
                      ¿No te llegó el mail de activación?{" "}
                      <Text style={styles.linkStrong}>Reenviar</Text>
                    </Text>
                  </TouchableOpacity>
                </Reveal>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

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
  sky: {
    position: "absolute",
    left: 24,
    right: 24,
  },
  stamp: {
    alignSelf: "flex-start",
  },
  buoy: {
    position: "absolute",
    top: -26,
    right: 24,
  },
  title: {
    fontFamily: Fonts.displayHeavy,
    letterSpacing: -4,
  },
  welcome: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  form: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    paddingHorizontal: 24,
    gap: 18,
  },
  tagline: {
    fontFamily: Fonts.display,
    fontSize: 18,
    lineHeight: 24,
  },
  fields: {
    gap: 12,
  },
  links: {
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  link: {
    fontSize: 14,
  },
  linkStrong: {
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});

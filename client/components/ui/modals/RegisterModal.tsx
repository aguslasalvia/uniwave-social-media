import {
  ArrowLeft,
  AtSign,
  LibraryBig,
  Lock,
  Mail,
  Phone,
  User,
  X,
} from "lucide-react-native";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Floating, Reveal, Tide, WaveMark } from "@/components/ui/brand";
import { SolidButton } from "@/components/ui/buttons";
import {
  FormInput,
  TypedDateInput,
  UniversityPicker,
} from "@/components/ui/forms";
import { ToastHost, useToast } from "@/components/ui/toast";
import { Fonts } from "@/constants/Design";
import { initialRegisterForm, RegisterForm } from "@/core/User";
import { useColors } from "@/hooks/useColors";
import { useKeyboardHeight } from "@/hooks/useKeyboardHeight";
import { useUniversities } from "@/hooks/useUniversities";
import { authService } from "@/services/authService";
import {
  DATE_ERROR,
  isUniversityEmail,
  isValidPassword,
  PASSWORD_ERROR,
  UNIVERSITY_EMAIL_ERROR,
} from "@/utils/validation";

const TITLES = ["¿Quién sos?", "Tu cuenta"];
// The tide rises with every step
const LEVELS = [0.4, 0.52];
const TITLE_ROOM = 190; // header and title, always above the water

interface RegisterModalProps {
  visible: boolean;
  onClose: () => void;
  onRegistered: (email: string) => void;
}

export function RegisterModal({
  visible,
  onClose,
  onRegistered,
}: RegisterModalProps) {
  const [form, setForm] = useState<RegisterForm>(initialRegisterForm);
  const [step, setStep] = useState(0);
  const universities = useUniversities(visible);
  const [isLoading, setIsLoading] = useState(false);
  // Set once the account exists: whether the activation email was sent
  const [result, setResult] = useState<{ emailSent: boolean } | null>(null);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();
  const { showToast } = useToast();

  const update = (field: keyof RegisterForm) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const passwordsMatch =
    !!form.confirmPassword && form.password === form.confirmPassword;

  // What is missing in the current step, if anything
  const getStepError = () => {
    if (step === 0) {
      if (!form.fullName.trim()) return "Escribí tu nombre";
      if (!form.username.trim()) return "Elegí un nombre de usuario";
      if (!form.dateOfBirth) return DATE_ERROR;
      if (!form.career.trim()) return "Escribí tu carrera";
      if (!form.university) return "Elegí tu facultad";
    } else {
      if (!isUniversityEmail(form.email)) return UNIVERSITY_EMAIL_ERROR;
      if (!form.phone.trim()) return "Escribí tu teléfono";
      if (!isValidPassword(form.password)) return PASSWORD_ERROR;
      if (!passwordsMatch) return "Las contraseñas no coinciden";
    }
    return null;
  };

  const handleNext = async () => {
    const error = getStepError();
    if (error) {
      showToast(error, "error");
      return;
    }
    if (step < TITLES.length - 1) {
      setStep(step + 1);
      return;
    }

    setIsLoading(true);
    try {
      setResult(await authService.register(form));
      onRegistered(form.email);
    } catch (error: any) {
      showToast(error.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    // Closing halfway keeps what was typed
    if (result) {
      setForm(initialRegisterForm);
      setStep(0);
      setResult(null);
    }
    onClose();
  };

  const handleBack = () => {
    if (isLoading) return;
    if (step === 0 || result) handleClose();
    else setStep(step - 1);
  };

  const university = universities?.find(({ id }) => id === form.university);
  const BackIcon = step === 0 ? X : ArrowLeft;
  const field = { showLabel: true, editable: !isLoading };

  const steps = [
    [
      <FormInput
        key="fullName"
        {...field}
        placeholder="Nombre completo"
        value={form.fullName}
        onChangeText={update("fullName")}
        icon={User}
        autoCapitalize="words"
        valid={!!form.fullName.trim()}
      />,
      <FormInput
        key="username"
        {...field}
        placeholder="Nombre de usuario"
        value={form.username}
        onChangeText={update("username")}
        icon={AtSign}
        valid={!!form.username.trim()}
      />,
      <TypedDateInput
        key="dateOfBirth"
        {...field}
        placeholder="Nacimiento (DD/MM/AAAA)"
        value={form.dateOfBirth}
        onChangeText={update("dateOfBirth")}
        valid={!!form.dateOfBirth}
      />,
      <FormInput
        key="career"
        {...field}
        placeholder="Carrera"
        value={form.career}
        onChangeText={update("career")}
        icon={LibraryBig}
        autoCapitalize="words"
        valid={!!form.career.trim()}
      />,
      <UniversityPicker
        key="university"
        universities={universities}
        selectedName={university?.name}
        onSelect={({ id }) => update("university")(id)}
        disabled={isLoading}
      />,
    ],
    [
      <FormInput
        key="email"
        {...field}
        placeholder="Correo universitario"
        value={form.email}
        onChangeText={update("email")}
        icon={Mail}
        keyboardType="email-address"
        valid={isUniversityEmail(form.email)}
      />,
      <FormInput
        key="phone"
        {...field}
        placeholder="Teléfono"
        value={form.phone}
        onChangeText={update("phone")}
        icon={Phone}
        keyboardType="phone-pad"
        valid={!!form.phone.trim()}
      />,
      <FormInput
        key="password"
        {...field}
        placeholder="Contraseña (mínimo 8)"
        value={form.password}
        onChangeText={update("password")}
        icon={Lock}
        secureTextEntry
        valid={isValidPassword(form.password)}
      />,
      <FormInput
        key="confirmPassword"
        {...field}
        placeholder="Repetí la contraseña"
        value={form.confirmPassword}
        onChangeText={update("confirmPassword")}
        icon={Lock}
        secureTextEntry
        valid={passwordsMatch}
        onSubmitEditing={handleNext}
      />,
    ],
  ];

  const tideLevel = result
    ? height + 120
    : Math.min(
        height * LEVELS[step] + keyboardHeight,
        height - insets.top - TITLE_ROOM,
      );
  // Text over the water
  const onWater = { color: colors.background };
  const footer = { paddingBottom: Math.max(insets.bottom, 16) + 12 };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleBack}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Tide color={colors.tint} level={tideLevel} title={null}>
          <Reveal variant="pop" delay={500} style={styles.buoy}>
            <Floating>
              <WaveMark size={70} color={colors.text} waveColor={colors.tint} />
            </Floating>
          </Reveal>
        </Tide>

        {/* RN's Modal opens its own native layer, so the toast host at the
            app root can't show through it — mount a local one here. */}
        <ToastHost />

        {result ? (
          <View style={[styles.done, footer]}>
            <View style={styles.doneMessage}>
              <Reveal delay={400}>
                <Text style={[styles.doneTitle, onWater]}>
                  {result.emailSent ? "¡Revisá\ntu mail!" : "¡Cuenta\ncreada!"}
                </Text>
              </Reveal>
              <Reveal delay={550}>
                <Text style={[styles.doneText, onWater]}>
                  {result.emailSent
                    ? `Mandamos un link a ${form.email} para activar tu cuenta.`
                    : "No pudimos mandar el mail de activación. Pedilo de nuevo desde el inicio de sesión."}
                </Text>
              </Reveal>
            </View>
            <Reveal delay={700}>
              <SolidButton
                title="Volver al inicio de sesión"
                onPress={handleClose}
                shadowColor={colors.background}
              />
            </Reveal>
          </View>
        ) : (
          <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
              <TouchableOpacity
                onPress={handleBack}
                style={styles.backButton}
                accessibilityLabel={step === 0 ? "Cerrar" : "Volver"}
              >
                <BackIcon size={24} color={colors.text} strokeWidth={2.5} />
              </TouchableOpacity>
              <Text style={[styles.progress, { color: colors.textMuted }]}>
                PASO {step + 1} DE {TITLES.length}
              </Text>
            </View>

            {/* The key replays the entrance on every step */}
            <Reveal key={`title-${step}`}>
              <Text style={[styles.title, { color: colors.text }]}>
                {TITLES[step]}
              </Text>
            </Reveal>

            <ScrollView
              key={`fields-${step}`}
              contentContainerStyle={styles.fields}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {steps[step].map((input, i) => (
                <Reveal key={input.key} delay={80 + Math.min(i, 6) * 70}>
                  {input}
                </Reveal>
              ))}
            </ScrollView>

            <View style={[styles.footer, footer]}>
              <SolidButton
                title={
                  step < TITLES.length - 1 ? "Siguiente" : "Crear cuenta"
                }
                onPress={handleNext}
                loading={isLoading}
                shadowColor={colors.background}
              />
            </View>
          </KeyboardAvoidingView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  buoy: {
    position: "absolute",
    top: -26,
    right: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 16,
    paddingRight: 24,
  },
  backButton: {
    padding: 8,
  },
  progress: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    letterSpacing: 1.4,
  },
  title: {
    marginTop: 18,
    marginBottom: 6,
    paddingHorizontal: 24,
    fontFamily: Fonts.displayHeavy,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.6,
  },
  fields: {
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  done: {
    flex: 1,
    paddingHorizontal: 24,
  },
  doneMessage: {
    flex: 1,
    justifyContent: "center",
    gap: 18,
  },
  doneTitle: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 64,
    lineHeight: 64,
    letterSpacing: -2.6,
  },
  doneText: {
    fontFamily: Fonts.display,
    fontSize: 18,
    lineHeight: 26,
  },
});

import { Lock, LogOut, Mail, Phone } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { GhostButton, SolidButton } from "@/components/ui/buttons";
import { FormInput, TypedDateInput } from "@/components/ui/forms";
import { ModalHeader } from "@/components/ui/modals/ModalHeader";
import { SectionLabel } from "@/components/ui/themed";
import { ToastHost, useToast } from "@/components/ui/toast";
import { UserProfile } from "@/core/User";
import { useColors } from "@/hooks/useColors";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import {
  DATE_ERROR,
  isUniversityEmail,
  isValidPassword,
  PASSWORD_ERROR,
  UNIVERSITY_EMAIL_ERROR,
} from "@/utils/validation";

const toForm = ({ email, phone, dateOfBirth }: UserProfile) => ({
  email,
  phone,
  dateOfBirth: dateOfBirth.split("T")[0],
  currentPassword: "",
  password: "",
  confirmPassword: "",
});

type SettingsForm = ReturnType<typeof toForm>;

const getProblem = (form: SettingsForm, profile: UserProfile) => {
  if (form.email !== profile.email && !isUniversityEmail(form.email))
    return UNIVERSITY_EMAIL_ERROR;
  if (!form.phone.trim()) return "Escribí tu teléfono";
  if (!form.dateOfBirth) return DATE_ERROR;
  if (form.password || form.confirmPassword) {
    if (!form.currentPassword) return "Escribí tu contraseña actual";
    if (!isValidPassword(form.password)) return PASSWORD_ERROR;
    if (form.password !== form.confirmPassword)
      return "Las contraseñas no coinciden";
  }
  return null;
};

const getChanges = (form: SettingsForm, profile: UserProfile) => {
  const changes: Record<string, string> = {};
  const saved = toForm(profile);
  if (form.email !== saved.email) changes.email = form.email.trim();
  if (form.phone !== saved.phone) changes.phone = form.phone.trim();
  if (form.dateOfBirth !== saved.dateOfBirth) {
    // The server expects an RFC3339 timestamp, not a bare YYYY-MM-DD date
    const [year, month, day] = form.dateOfBirth.split("-").map(Number);
    changes.dateOfBirth = new Date(year, month - 1, day).toISOString();
  }
  if (form.password) {
    changes.oldPassword = form.currentPassword;
    changes.password = form.password;
  }
  return changes;
};

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
}

/** The user's private data, their password and logging out. */
export function SettingsModal({
  visible,
  onClose,
  profile,
}: SettingsModalProps) {
  const colors = useColors();
  const { showToast } = useToast();
  const [form, setForm] = useState(() => toForm(profile));
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false); // asking to confirm the logout

  useEffect(() => {
    if (!visible) return;
    setForm(toForm(profile));
    setLeaving(false);
  }, [profile, visible]);

  const update = (field: keyof SettingsForm) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    const problem = getProblem(form, profile);
    if (problem) {
      showToast(problem, "error");
      return;
    }
    const changes = getChanges(form, profile);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      const { pendingEmail } = await userService.updateUserProfile(changes);
      onClose();
      showToast(
        pendingEmail
          ? `Para cambiar tu correo, confirmalo desde el mail que mandamos a ${pendingEmail}`
          : "Cambios guardados",
        "success",
      );
    } catch (error: any) {
      showToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* RN's Modal opens its own native layer, so the toast host at the
            app root can't show through it — mount a local one here. */}
        <ToastHost />
        <ModalHeader
          title="Ajustes"
          onClose={onClose}
          actionLabel={saving ? "Guardando..." : "Guardar"}
          onAction={handleSave}
          actionDisabled={saving}
        />

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.section}>
            <SectionLabel>Tus datos</SectionLabel>
            <Text style={[styles.hint, { color: colors.textMuted }]}>
              Solo los ves vos.
            </Text>
            <FormInput
              placeholder="Correo universitario"
              value={form.email}
              onChangeText={update("email")}
              icon={Mail}
              keyboardType="email-address"
              showLabel
            />
            <FormInput
              placeholder="Teléfono"
              value={form.phone}
              onChangeText={update("phone")}
              icon={Phone}
              keyboardType="phone-pad"
              showLabel
            />
            <TypedDateInput
              placeholder="Nacimiento (DD/MM/AAAA)"
              value={form.dateOfBirth}
              onChangeText={update("dateOfBirth")}
              showLabel
            />
          </View>

          <View style={styles.section}>
            <SectionLabel>Cambiar contraseña</SectionLabel>
            <FormInput
              placeholder="Contraseña actual"
              value={form.currentPassword}
              onChangeText={update("currentPassword")}
              icon={Lock}
              secureTextEntry
              showLabel
            />
            <FormInput
              placeholder="Contraseña nueva (mínimo 8)"
              value={form.password}
              onChangeText={update("password")}
              icon={Lock}
              secureTextEntry
              showLabel
            />
            <FormInput
              placeholder="Repetí la contraseña nueva"
              value={form.confirmPassword}
              onChangeText={update("confirmPassword")}
              icon={Lock}
              secureTextEntry
              showLabel
            />
          </View>

          {leaving ? (
            <View style={styles.section}>
              <Text style={[styles.question, { color: colors.text }]}>
                ¿Seguro que querés salir?
              </Text>
              <SolidButton
                title="Cerrar sesión"
                onPress={authService.logout}
                shadowColor={colors.danger}
                style={styles.button}
              />
              <GhostButton title="Cancelar" onPress={() => setLeaving(false)} />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.logout}
              onPress={() => setLeaving(true)}
              accessibilityRole="button"
            >
              <LogOut size={18} color={colors.danger} strokeWidth={2} />
              <Text style={[styles.logoutLabel, { color: colors.danger }]}>
                Cerrar sesión
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: 30,
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    gap: 12,
  },
  hint: {
    marginTop: -6,
    fontSize: 13.5,
  },
  question: {
    fontSize: 15.5,
  },
  button: {
    marginRight: 4, // room for the shadow
  },
  logout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 10,
  },
  logoutLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
});

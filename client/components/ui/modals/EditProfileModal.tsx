import { AtSign, LibraryBig, User } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";

import { FormInput, UniversityPicker } from "@/components/ui/forms";
import { ModalHeader } from "@/components/ui/modals/ModalHeader";
import { ToastHost, useToast } from "@/components/ui/toast";
import { UserProfile } from "@/core/User";
import { useColors } from "@/hooks/useColors";
import { useUniversities } from "@/hooks/useUniversities";
import { userService } from "@/services/userService";

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  profile: UserProfile;
}

/** What everyone sees of the user. The private data is in SettingsModal. */
export function EditProfileModal({
  visible,
  onClose,
  profile,
}: EditProfileModalProps) {
  const colors = useColors();
  const { showToast } = useToast();
  const universities = useUniversities(visible);
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) setForm(profile);
  }, [profile, visible]);

  const update =
    (field: "fullName" | "username" | "career" | "university") =>
    (value: string) =>
      setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    const changes = {
      fullName: form.fullName.trim(),
      username: form.username.trim(),
      career: form.career.trim(),
      // Only when it changed: the server looks it up by name
      ...(form.university !== profile.university && {
        university: form.university,
      }),
    };
    if (!changes.fullName || !changes.username || !changes.career) {
      showToast("Completá tu nombre, usuario y carrera", "error");
      return;
    }

    setSaving(true);
    try {
      await userService.updateUserProfile(changes);
      onClose();
      showToast("Perfil actualizado", "success");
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
          title="Editar perfil"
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
          <FormInput
            placeholder="Nombre completo"
            value={form.fullName}
            onChangeText={update("fullName")}
            icon={User}
            autoCapitalize="words"
            showLabel
          />
          <FormInput
            placeholder="Nombre de usuario"
            value={form.username}
            onChangeText={update("username")}
            icon={AtSign}
            showLabel
          />
          <FormInput
            placeholder="Carrera"
            value={form.career}
            onChangeText={update("career")}
            icon={LibraryBig}
            autoCapitalize="words"
            showLabel
          />
          <UniversityPicker
            universities={universities}
            selectedName={form.university}
            onSelect={({ name }) => update("university")(name)}
          />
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
    gap: 12,
    padding: 20,
    paddingBottom: 40,
  },
});

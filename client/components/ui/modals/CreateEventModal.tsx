import * as ImagePicker from "expo-image-picker";
import { CircleX, ImagePlus, MapPin, Type } from "lucide-react-native";
import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { GhostButton } from "@/components/ui/buttons";
import { FormInput, TypedDateInput, TypedTimeInput } from "@/components/ui/forms";
import { ModalHeader } from "@/components/ui/modals/ModalHeader";
import { ToastHost, useToast } from "@/components/ui/toast";
import { Radius } from "@/constants/Design";
import { CreateEventForm, initialEventForm } from "@/core/Event";
import { useColors } from "@/hooks/useColors";
import { eventService } from "@/services/eventService";

const getProblem = ({ title, location, date, time }: CreateEventForm) => {
  if (!title.trim()) return "Ponele un nombre al evento";
  if (!date) return "Revisá la fecha: día, mes y año, de hoy en adelante";
  if (!time) return "Revisá la hora, por ejemplo 18:30";
  if (new Date(`${date}T${time}:00`) <= new Date()) return "Esa hora ya pasó";
  if (!location.trim()) return "Contá dónde es";
  return null;
};

interface CreateEventModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateEventModal({
  visible,
  onClose,
  onCreated,
}: CreateEventModalProps) {
  const colors = useColors();
  const { showToast } = useToast();
  const [form, setForm] = useState(initialEventForm);
  const [saving, setSaving] = useState(false);

  const setField = (field: keyof CreateEventForm) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const setImage = (image: string | null) =>
    setForm((prev) => ({ ...prev, image }));

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [2, 1],
        quality: 0.8,
      });
      if (!result.canceled) setImage(result.assets[0].uri);
    } catch {
      showToast("No se pudo abrir la galería", "error");
    }
  };

  const handleCreate = async () => {
    const problem = getProblem(form);
    if (problem) {
      showToast(problem, "error");
      return;
    }

    setSaving(true);
    try {
      await eventService.create(form);
      setForm(initialEventForm);
      onClose();
      onCreated();
    } catch (error: any) {
      // Keep the modal open so the data is not lost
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
          title="Nuevo evento"
          onClose={onClose}
          actionLabel={saving ? "Creando..." : "Crear"}
          onAction={handleCreate}
          actionDisabled={saving}
        />

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <FormInput
            placeholder="Nombre del evento"
            value={form.title}
            onChangeText={setField("title")}
            icon={Type}
            autoCapitalize="sentences"
            maxLength={80}
            showLabel
            valid={!!form.title.trim()}
          />
          <View style={styles.when}>
            <TypedDateInput
              placeholder="Día (DD/MM/AAAA)"
              value={form.date}
              onChangeText={setField("date")}
              style={styles.date}
              future
              showLabel
              valid={!!form.date}
            />
            <TypedTimeInput
              placeholder="Hora"
              value={form.time}
              onChangeText={setField("time")}
              style={styles.time}
            />
          </View>
          <FormInput
            placeholder="Lugar"
            value={form.location}
            onChangeText={setField("location")}
            icon={MapPin}
            autoCapitalize="sentences"
            maxLength={120}
            showLabel
            valid={!!form.location.trim()}
          />
          <TextInput
            style={[
              styles.description,
              {
                color: colors.text,
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            placeholder="Contá de qué se trata (opcional)"
            placeholderTextColor={colors.textMuted}
            value={form.description}
            onChangeText={setField("description")}
            multiline
            maxLength={1000}
            textAlignVertical="top"
            accessibilityLabel="Descripción"
          />
          {form.image ? (
            <View>
              <Image source={{ uri: form.image }} style={styles.image} />
              <TouchableOpacity
                style={styles.removeImage}
                onPress={() => setImage(null)}
                accessibilityLabel="Quitar imagen"
              >
                <CircleX size={26} color="#ffffff" fill="rgba(0,0,0,0.55)" />
              </TouchableOpacity>
            </View>
          ) : (
            <GhostButton
              title="Agregar una imagen"
              icon={ImagePlus}
              onPress={pickImage}
            />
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
    gap: 12,
    padding: 20,
    paddingBottom: 40,
  },
  when: {
    flexDirection: "row",
    gap: 12,
  },
  date: {
    flex: 3,
  },
  time: {
    flex: 2,
  },
  description: {
    minHeight: 120,
    borderWidth: 1.5,
    borderRadius: Radius.action,
    padding: 16,
    fontSize: 15,
    lineHeight: 22,
    // Web: no browser outline
    outlineStyle: "solid",
    outlineWidth: 0,
  },
  image: {
    width: "100%",
    aspectRatio: 2,
    borderRadius: Radius.action,
  },
  removeImage: {
    position: "absolute",
    top: 10,
    right: 10,
  },
});

import { CalendarDays, LucideIcon, MapPin, Users } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { GhostButton, SolidButton } from "@/components/ui/buttons";
import { ModalHeader } from "@/components/ui/modals/ModalHeader";
import { ToastHost, useToast } from "@/components/ui/toast";
import { Fonts, Radius } from "@/constants/Design";
import { Event } from "@/core/Event";
import { useColors } from "@/hooks/useColors";
import { useUserProfile } from "@/hooks/useUserProfile";
import { eventService } from "@/services/eventService";
import { eventDate } from "@/utils/time";

interface EventModalProps {
  event: Event | null; // null keeps it closed
  onClose: () => void;
  onToggleAttendance: (event: Event) => void;
  onOrganizerPress: (userId: string) => void;
  onDeleted: (eventId: string) => void;
}

export function EventModal({
  event,
  onClose,
  onToggleAttendance,
  onOrganizerPress,
  onDeleted,
}: EventModalProps) {
  const colors = useColors();
  const profile = useUserProfile();
  const { showToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => setConfirming(false), [event?.id]);

  const handleDelete = async (eventId: string) => {
    setDeleting(true);
    try {
      await eventService.delete(eventId);
      onDeleted(eventId);
      onClose();
      showToast("Evento borrado", "success");
    } catch {
      showToast("No se pudo borrar. Probá de nuevo.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const detail = (Icon: LucideIcon, text: string) => (
    <View style={styles.detail}>
      <Icon size={18} color={colors.tint} strokeWidth={2} />
      <Text style={[styles.detailText, { color: colors.text }]}>{text}</Text>
    </View>
  );

  const content = ({
    id,
    title,
    description,
    location,
    imageUrl,
    startsAt,
    organizer,
    attendees,
    attending,
  }: Event) => {
    const { weekday, day, month, time } = eventDate(startsAt);
    return (
      <ScrollView contentContainerStyle={styles.content}>
        {!!imageUrl && (
          <Image
            source={{ uri: imageUrl }}
            style={[styles.image, { backgroundColor: colors.surfaceMuted }]}
          />
        )}
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        <View style={styles.details}>
          {detail(CalendarDays, `${weekday} ${day} ${month}, ${time}`)}
          {detail(MapPin, location)}
          {detail(
            Users,
            attendees === 1 ? "Va 1 persona" : `Van ${attendees} personas`,
          )}
        </View>
        {!!description && (
          <Text style={[styles.description, { color: colors.text }]}>
            {description}
          </Text>
        )}
        <TouchableOpacity onPress={() => onOrganizerPress(organizer.id)}>
          <Text style={[styles.organizer, { color: colors.textMuted }]}>
            Organiza{" "}
            <Text style={[styles.organizerName, { color: colors.text }]}>
              {organizer.fullName || organizer.username}
            </Text>
          </Text>
        </TouchableOpacity>

        {confirming ? (
          <>
            <Text style={[styles.description, { color: colors.text }]}>
              ¿Borrar el evento? Desaparece para todos y no se puede deshacer.
            </Text>
            <SolidButton
              title="Borrar"
              onPress={() => handleDelete(id)}
              loading={deleting}
              shadowColor={colors.danger}
              style={styles.button}
            />
            <GhostButton
              title="Cancelar"
              onPress={() => setConfirming(false)}
              disabled={deleting}
            />
          </>
        ) : (
          <>
            {attending ? (
              <GhostButton
                title="Ya no voy"
                onPress={() => onToggleAttendance(event!)}
              />
            ) : (
              <SolidButton
                title="Me anoto"
                onPress={() => onToggleAttendance(event!)}
                style={styles.button}
              />
            )}
            {organizer.id === profile?.id && (
              <TouchableOpacity
                style={styles.delete}
                onPress={() => setConfirming(true)}
              >
                <Text style={[styles.organizerName, { color: colors.danger }]}>
                  Borrar evento
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
    );
  };

  return (
    <Modal
      visible={event !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* RN's Modal opens its own native layer, so the toast host at the
            app root can't show through it — mount a local one here. */}
        <ToastHost />
        <ModalHeader title="Evento" onClose={onClose} />
        {event && content(event)}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: 18,
    padding: 20,
    paddingBottom: 40,
  },
  image: {
    width: "100%",
    aspectRatio: 2,
    borderRadius: Radius.card,
  },
  title: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.8,
  },
  details: {
    gap: 10,
  },
  detail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  detailText: {
    flex: 1,
    fontSize: 15,
  },
  description: {
    fontSize: 15.5,
    lineHeight: 23,
  },
  organizer: {
    fontSize: 14,
  },
  organizerName: {
    fontSize: 14,
    fontWeight: "600",
  },
  button: {
    marginRight: 4, // room for the shadow
  },
  delete: {
    alignItems: "center",
    padding: 10,
  },
});

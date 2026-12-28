import React from "react";
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";

import { ToggleButton } from "@/components/ui/buttons";
import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius } from "@/constants/Design";
import { Event } from "@/core/Event";
import { useColors } from "@/hooks/useColors";
import { eventDate } from "@/utils/time";

interface EventCardProps {
  event: Event;
  onPress: () => void;
  onToggleAttendance: () => void;
  style?: StyleProp<ViewStyle>;
}

/** An event with its date, which takes the place of the photo if it has none. */
export function EventCard({
  event,
  onPress,
  onToggleAttendance,
  style,
}: EventCardProps) {
  const colors = useColors();
  const { weekday, day, month, time } = eventDate(event.startsAt);

  const tinted = { backgroundColor: withAlpha(colors.tint, 0.14) };

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
    >
      {event.imageUrl ? (
        <Image
          source={{ uri: event.imageUrl }}
          style={[styles.banner, { backgroundColor: colors.surfaceMuted }]}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.banner, styles.bigDate, tinted]}>
          <Text style={[styles.bigDay, { color: colors.tint }]}>{day}</Text>
          <Text style={[styles.bigMonth, { color: colors.tint }]}>{month}</Text>
        </View>
      )}
      <View style={styles.main}>
        {!!event.imageUrl && (
          <View style={[styles.date, tinted]}>
            <Text style={[styles.day, { color: colors.tint }]}>{day}</Text>
            <Text style={[styles.month, { color: colors.tint }]}>{month}</Text>
          </View>
        )}
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {event.title}
          </Text>
          <Text
            style={[styles.detail, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {weekday} {time} · {event.location}
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={[styles.detail, { color: colors.textMuted }]}>
          {event.attendees === 1 ? "Va 1 persona" : `Van ${event.attendees}`}
        </Text>
        <ToggleButton
          active={event.attending}
          label="Me anoto"
          activeLabel="Voy"
          onPress={onToggleAttendance}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    justifyContent: "space-between",
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: 14,
  },
  banner: {
    width: "100%",
    aspectRatio: 2,
    borderRadius: Radius.action,
  },
  bigDate: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 8,
    paddingTop: 22,
  },
  bigDay: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -2,
  },
  bigMonth: {
    fontFamily: Fonts.display,
    fontSize: 24,
  },
  main: {
    flexDirection: "row",
    gap: 12,
  },
  date: {
    width: 48,
    height: 52,
    borderRadius: Radius.action,
    alignItems: "center",
    justifyContent: "center",
  },
  day: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 21,
    lineHeight: 24,
  },
  month: {
    fontFamily: Fonts.mono,
    fontSize: 11,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 16.5,
    lineHeight: 21,
  },
  detail: {
    fontSize: 12.5,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});

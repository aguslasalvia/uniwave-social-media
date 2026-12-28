import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { ToggleButton } from "@/components/ui/buttons";
import { withAlpha } from "@/constants/Colors";
import { Fonts } from "@/constants/Design";
import { UserSummary } from "@/core/User";
import { useColors } from "@/hooks/useColors";
import { shortUniversity } from "@/utils/university";

interface PersonRowProps {
  person: UserSummary;
  onPress: () => void;
  onToggleFollow?: () => void; // without it, there is no button
}

/** A student in a list, with the button to follow them. */
export function PersonRow({ person, onPress, onToggleFollow }: PersonRowProps) {
  const colors = useColors();
  const name = person.fullName || person.username;

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.person}
        onPress={onPress}
        accessibilityLabel={`Ver el perfil de ${name}`}
      >
        {person.avatar ? (
          <Image source={{ uri: person.avatar }} style={styles.avatar} />
        ) : (
          <View
            style={[
              styles.avatar,
              { backgroundColor: withAlpha(colors.tint, 0.16) },
            ]}
          >
            <Text style={[styles.initial, { color: colors.tint }]}>
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.text}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {name}
          </Text>
          <Text
            style={[styles.detail, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {person.career}
          </Text>
          <Text
            style={[styles.detail, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {shortUniversity(person.university)}
          </Text>
        </View>
      </TouchableOpacity>
      {onToggleFollow && (
        <ToggleButton
          active={person.followedByMe}
          label="Seguir"
          activeLabel="Siguiendo"
          onPress={onToggleFollow}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  person: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    fontFamily: Fonts.display,
    fontSize: 19,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
  },
  detail: {
    fontSize: 12.5,
  },
});

import React from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { Radius } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { usePulse } from "@/hooks/usePulse";

/** Empty card with the outline of a PostCard while the posts load. */
export function SkeletonPost({ withImage = false }: { withImage?: boolean }) {
  const colors = useColors();
  const pulse = usePulse();
  const bone = { backgroundColor: colors.border };

  return (
    <Animated.View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pulse,
      ]}
    >
      {withImage ? (
        <View style={[styles.photo, bone]} />
      ) : (
        <View style={[styles.line, styles.longLine, bone]} />
      )}
      <View style={[styles.line, bone]} />
      <View style={styles.signature}>
        <View style={[styles.avatar, bone]} />
        <View style={[styles.name, bone]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: 16,
  },
  photo: {
    width: "100%",
    aspectRatio: 1.25,
    borderRadius: Radius.action,
  },
  line: {
    width: "60%",
    height: 18,
    borderRadius: Radius.stamp,
  },
  longLine: {
    width: "90%",
  },
  signature: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 6,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  name: {
    width: "35%",
    height: 11,
    borderRadius: Radius.stamp,
  },
});

import React from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { Radius } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { usePulse } from "@/hooks/usePulse";

/** Outline of a person or event while the list loads. */
export function SkeletonRow() {
  const pulse = usePulse();
  const bone = { backgroundColor: useColors().border };

  return (
    <Animated.View style={[styles.row, pulse]}>
      <View style={[styles.avatar, bone]} />
      <View style={styles.text}>
        <View style={[styles.line, bone]} />
        <View style={[styles.line, styles.shortLine, bone]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  text: {
    flex: 1,
    gap: 8,
  },
  line: {
    width: "70%",
    height: 12,
    borderRadius: Radius.stamp,
  },
  shortLine: {
    width: "45%",
  },
});

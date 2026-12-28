import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

import { Fonts, Radius } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";

interface ToggleButtonProps {
  active: boolean;
  label: string;
  activeLabel: string;
  onPress: () => void;
}

/** Small button for something that is on or off, such as following. */
export function ToggleButton({
  active,
  label,
  activeLabel,
  onPress,
}: ToggleButtonProps) {
  const colors = useColors();

  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.button,
        {
          backgroundColor: active ? "transparent" : colors.text,
          borderColor: active ? colors.border : colors.text,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: active ? colors.textMuted : colors.background },
        ]}
      >
        {active ? activeLabel : label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1.5,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  label: {
    fontFamily: Fonts.display,
    fontSize: 13,
  },
});

import { Check, ChevronDown, GraduationCap } from "lucide-react-native";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Reveal } from "@/components/ui/brand";
import { Radius } from "@/constants/Design";
import { University } from "@/core/University";
import { useColors } from "@/hooks/useColors";

interface UniversityPickerProps {
  universities?: University[]; // undefined while they load
  selectedName?: string;
  onSelect: (university: University) => void;
  disabled?: boolean;
}

/** Field that unfolds the list of universities under it. */
export function UniversityPicker({
  universities,
  selectedName,
  onSelect,
  disabled = false,
}: UniversityPickerProps) {
  const colors = useColors();
  const [choosing, setChoosing] = useState(false);

  return (
    <View style={styles.options}>
      <Pressable
        onPress={() => setChoosing(!choosing)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ expanded: choosing }}
        style={[
          styles.option,
          {
            backgroundColor: colors.surface,
            borderColor: choosing ? colors.tint : colors.border,
          },
        ]}
      >
        <GraduationCap
          size={19}
          color={choosing ? colors.tint : colors.textMuted}
          strokeWidth={2}
        />
        <Text
          style={[
            styles.label,
            { color: selectedName ? colors.text : colors.textMuted },
          ]}
        >
          {selectedName || "Facultad"}
        </Text>
        {selectedName ? (
          <Check size={18} color={colors.tint} strokeWidth={3} />
        ) : (
          <ChevronDown size={18} color={colors.textMuted} strokeWidth={2} />
        )}
      </Pressable>

      {choosing && !universities && <ActivityIndicator color={colors.text} />}
      {choosing &&
        universities?.map((university, i) => (
          <Reveal key={university.id} delay={Math.min(i, 6) * 40}>
            <Pressable
              onPress={() => {
                onSelect(university);
                setChoosing(false);
              }}
              accessibilityRole="button"
              style={[
                styles.option,
                { backgroundColor: colors.surface, borderColor: colors.tint },
              ]}
            >
              <Text style={[styles.label, { color: colors.text }]}>
                {university.name}
              </Text>
            </Pressable>
          </Reveal>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: 8,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    borderRadius: Radius.action,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  label: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
});

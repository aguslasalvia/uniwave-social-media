import { LucideIcon } from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Fonts } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

/** Icon, title and hint shown in place of a list with no content. */
export function EmptyState({ icon: Icon, title, subtitle }: EmptyStateProps) {
  const colors = useColors();

  return (
    <View style={styles.emptyState}>
      <Icon size={30} color={colors.textMuted} strokeWidth={1.6} />
      <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
        {title}
      </Text>
      <Text style={[styles.emptyStateSubtitle, { color: colors.textMuted }]}>
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyStateTitle: {
    fontFamily: Fonts.display,
    fontSize: 16,
    marginTop: 8,
  },
  emptyStateSubtitle: {
    fontSize: 13.5,
    textAlign: "center",
    lineHeight: 19,
  },
});

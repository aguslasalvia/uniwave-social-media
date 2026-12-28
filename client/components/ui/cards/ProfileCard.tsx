import { Waves } from "lucide-react-native";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { Stamp } from "@/components/ui/brand";
import { SectionLabel } from "@/components/ui/themed";
import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius, hardShadow } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";

interface ProfileCardProps {
  fullName: string;
  username: string;
  career: string;
  university: string;
  avatar?: string;
  posts: number;
  followers: number;
  following: number;
}

/**
 * Student-ID card: the landing's print language applied to a profile —
 * surface card with tinted border, the signature hard shadow, a rotated
 * university stamp and a faint wave watermark, like a campus credential.
 */
export function ProfileCard({
  fullName,
  username,
  career,
  university,
  avatar,
  posts,
  followers,
  following,
}: ProfileCardProps) {
  const colors = useColors();

  const Stat = ({ value, label }: { value: number; label: string }) => (
    <Text style={[styles.statText, { color: colors.textMuted }]}>
      <Text style={[styles.statNumber, { color: colors.text }]}>{value}</Text>
      {` ${label}`}
    </Text>
  );

  return (
    <View
      style={[
        styles.idCard,
        {
          backgroundColor: colors.surface,
          borderColor: withAlpha(colors.tint, 0.25),
          boxShadow: hardShadow(withAlpha(colors.tint, 0.4)),
        },
      ]}
    >
      <Waves
        size={120}
        color={colors.tint}
        strokeWidth={1.3}
        style={styles.idWatermark}
      />

      <SectionLabel style={styles.idLabel}>
        UniWave · Estudiante
      </SectionLabel>

      <View style={styles.idBody}>
        <View
          style={[
            styles.avatarRing,
            {
              borderColor: withAlpha(colors.tint, 0.5),
              backgroundColor: colors.background,
            },
          ]}
        >
          {avatar ? (
            <Image
              source={{ uri: avatar }}
              style={styles.avatar}
            />
          ) : (
            <View
              style={[
                styles.avatar,
                styles.avatarFallback,
                { backgroundColor: withAlpha(colors.tint, 0.14) },
              ]}
            >
              <Text
                style={[styles.avatarInitial, { color: colors.tint }]}
              >
                {(fullName || "U")
                  .charAt(0)
                  .toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.text }]}>
            {fullName}
          </Text>
          <Text style={[styles.profileHandle, { color: colors.tint }]}>
            {`@${username}`}
          </Text>
          <Text
            style={[
              styles.profileDetail,
              { color: colors.textMuted },
            ]}
            numberOfLines={1}
          >
            {career}
          </Text>
        </View>
      </View>

      <Stamp style={styles.idStamp}>
        {university}
      </Stamp>

      <View
        style={[styles.idDivider, { backgroundColor: colors.border }]}
      />

      <View style={styles.statsRow}>
        <Stat value={posts} label="posts" />
        <Text style={[styles.statDot, { color: colors.textMuted }]}>
          ·
        </Text>
        <Stat value={followers} label="seguidores" />
        <Text style={[styles.statDot, { color: colors.textMuted }]}>
          ·
        </Text>
        <Stat value={following} label="siguiendo" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  idCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 18,
    borderWidth: 1.5,
    borderRadius: Radius.card,
    overflow: "hidden",
  },
  idWatermark: {
    position: "absolute",
    right: -16,
    bottom: -22,
    opacity: 0.08,
    transform: [{ rotate: "-8deg" }],
  },
  idLabel: {
    fontSize: 10,
    marginBottom: 14,
  },
  idBody: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  idStamp: {
    alignSelf: "flex-start",
    marginBottom: 16,
  },
  idDivider: {
    height: StyleSheet.hairlineWidth,
    marginBottom: 12,
  },
  avatarRing: {
    borderWidth: 2,
    borderRadius: 42,
    padding: 2,
    marginRight: 14,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  avatarFallback: {
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitial: {
    fontSize: 34,
    fontWeight: "800",
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  profileName: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 21,
    letterSpacing: -0.4,
  },
  // The @handle reads as a code identifier, so it gets the mono face
  // (like emails and labels on the landing page).
  profileHandle: {
    fontFamily: Fonts.mono,
    fontSize: 12.5,
  },
  profileDetail: {
    fontSize: 13.5,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statText: {
    fontSize: 13.5,
  },
  statNumber: {
    fontFamily: Fonts.display,
    fontSize: 14,
  },
  statDot: {
    fontSize: 13.5,
  },
});

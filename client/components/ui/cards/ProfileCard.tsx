import { Camera, Waves } from "lucide-react-native";
import React from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { Stamp } from "@/components/ui/brand";
import { SectionLabel } from "@/components/ui/themed";
import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius, hardShadow } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { shortUniversity } from "@/utils/university";

interface ProfileCardProps {
  fullName: string;
  username: string;
  career: string;
  university: string;
  avatar?: string;
  // undefined while they load
  posts?: number;
  followers?: number;
  following?: number;
  onAvatarPress?: () => void; // allows to change the photo
  uploadingAvatar?: boolean;
  onFollowersPress: () => void;
  onFollowingPress: () => void;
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
  onAvatarPress,
  uploadingAvatar = false,
  onFollowersPress,
  onFollowingPress,
}: ProfileCardProps) {
  const colors = useColors();

  const stat = (value: number | undefined, label: string, onPress?: () => void) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      hitSlop={{ top: 12, bottom: 12, left: 4, right: 4 }}
    >
      <Text style={[styles.statText, { color: colors.textMuted }]}>
        <Text style={[styles.statNumber, { color: colors.text }]}>
          {value ?? "–"}
        </Text>
        {` ${label}`}
      </Text>
    </TouchableOpacity>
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
        <TouchableOpacity
          onPress={onAvatarPress}
          disabled={!onAvatarPress || uploadingAvatar}
          accessibilityLabel={onAvatarPress && "Cambiar la foto de perfil"}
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
          {onAvatarPress && (
            <View
              style={[
                styles.avatarBadge,
                { backgroundColor: colors.text, borderColor: colors.surface },
              ]}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size={13} color={colors.background} />
              ) : (
                <Camera size={13} color={colors.background} strokeWidth={2.4} />
              )}
            </View>
          )}
        </TouchableOpacity>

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
        {shortUniversity(university)}
      </Stamp>

      <View
        style={[styles.idDivider, { backgroundColor: colors.border }]}
      />

      <View style={styles.statsRow}>
        {stat(posts, posts === 1 ? "publicación" : "publicaciones")}
        {stat(
          followers,
          followers === 1 ? "seguidor" : "seguidores",
          onFollowersPress,
        )}
        {stat(following, "siguiendo", onFollowingPress)}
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
  avatarBadge: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 28,
    height: 28,
    borderWidth: 2.5,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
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
    flexWrap: "wrap",
    columnGap: 14,
    rowGap: 6,
  },
  statText: {
    fontSize: 13.5,
  },
  statNumber: {
    fontFamily: Fonts.display,
    fontSize: 14,
  },
});

import {
  Ellipsis,
  Heart,
  Lock,
  MessageCircle,
  Users,
} from "lucide-react-native";
import React, { useEffect, useRef } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius } from "@/constants/Design";
import { Post } from "@/core/Post";
import { useColors } from "@/hooks/useColors";
import { timeAgo } from "@/utils/time";

const SHORT_NOTE = 80; // characters

function LikeIcon({ liked }: { liked: boolean }) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const wasLiked = useRef(liked);

  useEffect(() => {
    if (liked && !wasLiked.current) {
      scale.value = withSequence(
        withTiming(1.35, { duration: 110 }),
        withSpring(1, { damping: 8, stiffness: 220, mass: 1 }),
      );
    }
    wasLiked.current = liked;
  }, [liked, scale]);

  const beat = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={beat}>
      <Heart
        size={18}
        color={liked ? colors.danger : colors.textMuted}
        fill={liked ? colors.danger : "none"}
        strokeWidth={2}
      />
    </Animated.View>
  );
}

interface PostCardProps {
  post: Post;
  compact?: boolean; // half-width card, shown next to another one
  onLike: () => void;
  onComment: () => void;
  onAuthorPress?: () => void;
  onMore?: () => void;
}

/** A post: what it says comes first, who wrote it signs at the bottom. */
export function PostCard({
  post,
  compact = false,
  onLike,
  onComment,
  onAuthorPress,
  onMore,
}: PostCardProps) {
  const colors = useColors();
  const { user, content, likedByMe } = post;

  const name = user.fullName || user.username;
  const image = post.imageUrl?.[0];
  const PrivacyIcon = post.privacy === "friends" ? Users : Lock;

  const more = onMore && (
    <TouchableOpacity
      style={styles.more}
      onPress={onMore}
      accessibilityLabel="Opciones de la publicación"
    >
      <Ellipsis size={18} color={colors.textMuted} strokeWidth={2} />
    </TouchableOpacity>
  );

  return (
    <Pressable
      onPress={onComment}
      style={[
        styles.card,
        compact && styles.compactCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {image && (
        <Image
          source={{ uri: image }}
          style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
          resizeMode="cover"
        />
      )}
      <Text
        style={[
          styles.content,
          !image && content.length <= SHORT_NOTE && styles.shortNote,
          compact && styles.compactNote,
          { color: colors.text },
        ]}
      >
        {content}
      </Text>

      <View style={[styles.footer, compact && styles.compactFooter]}>
        <View style={[styles.signature, !compact && styles.fill]}>
          <TouchableOpacity
            style={styles.author}
            onPress={onAuthorPress}
            disabled={!onAuthorPress}
            accessibilityLabel={`Ver el perfil de ${name}`}
          >
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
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
            <View style={styles.fill}>
              <Text
                style={[styles.name, { color: colors.text }]}
                numberOfLines={1}
              >
                {compact ? name.split(" ")[0] : name}
              </Text>
              <View style={styles.details}>
                <Text style={[styles.detail, { color: colors.textMuted }]}>
                  {timeAgo(post.createdAt)}
                </Text>
                {post.privacy !== "public" && (
                  <PrivacyIcon
                    size={11}
                    color={colors.textMuted}
                    strokeWidth={2.2}
                  />
                )}
              </View>
            </View>
          </TouchableOpacity>
          {compact && more}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.action}
            onPress={onLike}
            accessibilityLabel={likedByMe ? "Quitar me gusta" : "Me gusta"}
          >
            <LikeIcon liked={likedByMe} />
            <Text
              style={[
                styles.count,
                { color: likedByMe ? colors.danger : colors.textMuted },
              ]}
            >
              {post.likesCount}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.action}
            onPress={onComment}
            accessibilityLabel="Comentar"
          >
            <MessageCircle size={18} color={colors.textMuted} strokeWidth={2} />
            <Text style={[styles.count, { color: colors.textMuted }]}>
              {post.comments}
            </Text>
          </TouchableOpacity>
          {!compact && more}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    borderWidth: 1,
    borderRadius: Radius.card,
    padding: 16,
    paddingBottom: 10,
  },
  compactCard: {
    flex: 1,
    justifyContent: "space-between",
    padding: 14,
    paddingBottom: 6,
  },
  photo: {
    width: "100%",
    aspectRatio: 1.25,
    borderRadius: Radius.action,
  },
  content: {
    fontSize: 15.5,
    lineHeight: 23,
  },
  shortNote: {
    fontFamily: Fonts.display,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  compactNote: {
    fontSize: 16,
    lineHeight: 21,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
  },
  compactFooter: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 2,
  },
  fill: {
    flex: 1,
  },
  signature: {
    flexDirection: "row",
    alignItems: "center",
  },
  author: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    fontFamily: Fonts.display,
    fontSize: 14,
  },
  name: {
    fontSize: 13.5,
    fontWeight: "600",
  },
  details: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  detail: {
    fontSize: 11.5,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: -8,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  count: {
    fontSize: 13,
    fontWeight: "600",
  },
  more: {
    padding: 8,
    marginRight: -8,
  },
});

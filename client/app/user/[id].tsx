import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, UserRound, Waves } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CommentsModal,
  EmptyState,
  GhostButton,
  PostCard,
  PostOptionsModal,
  ProfileCard,
  SkeletonPost,
  SkeletonRow,
  SolidButton,
  useToast,
} from "@/components";
import { Fonts } from "@/constants/Design";
import { Post } from "@/core/Post";
import { PublicProfile } from "@/core/User";
import { useColors } from "@/hooks/useColors";
import { usePostList } from "@/hooks/usePostList";
import { postService } from "@/services/postService";
import { userService } from "@/services/userService";

const relationText = (profile: PublicProfile) => {
  if (profile.isFriend) return "Se siguen mutuamente";
  if (profile.followsMe) return "Te sigue";
  return null;
};

export default function UserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [updatingFollow, setUpdatingFollow] = useState(false);

  const fetchPage = useCallback(
    (before?: string) => postService.fetchUserPosts(id, before),
    [id],
  );
  const { posts, loading, refresh, loadMore, toggleLike, countNewComment } =
    usePostList(fetchPage);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [optionsPost, setOptionsPost] = useState<Post | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      setProfile(await userService.getPublicProfile(id));
      await refresh();
    } catch {
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, [id, refresh]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleFollowPress = async () => {
    if (!profile) return;
    setUpdatingFollow(true);
    try {
      if (profile.followedByMe) {
        await userService.unfollow(id);
      } else {
        await userService.follow(id);
      }
      // Becoming friends (or not anymore) also changes which posts are visible.
      await loadProfile();
    } catch {
      showToast("No se pudo actualizar. Probá de nuevo.", "error");
    } finally {
      setUpdatingFollow(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  const openConnections = (list: "followers" | "following") =>
    router.push({ pathname: "/user/connections", params: { id, list } });

  const relation = profile && relationText(profile);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          accessibilityLabel="Volver"
        >
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Perfil</Text>
      </View>

      {profileLoading && (
        <View style={styles.loading}>
          <SkeletonRow />
          <SkeletonPost />
          <SkeletonPost withImage />
        </View>
      )}

      {!profileLoading && !profile && (
        <EmptyState
          icon={UserRound}
          title="No pudimos mostrar este perfil"
          subtitle="Puede que la cuenta no exista o que haya fallado la conexión"
        />
      )}

      {profile && (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.post}>
              <PostCard
                post={item}
                onLike={() => toggleLike(item)}
                onComment={() => setCommentsPostId(item.id)}
                onMore={
                  item.privacy === "public"
                    ? () => setOptionsPost(item)
                    : undefined
                }
              />
            </View>
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <>
              <ProfileCard
                fullName={profile.fullName}
                username={profile.username}
                career={profile.career}
                university={profile.university}
                avatar={profile.avatar}
                posts={profile.posts}
                followers={profile.followers}
                following={profile.following}
                onFollowersPress={() => openConnections("followers")}
                onFollowingPress={() => openConnections("following")}
              />
              <View style={styles.follow}>
                {profile.followedByMe ? (
                  <GhostButton
                    title="Dejar de seguir"
                    onPress={handleFollowPress}
                    disabled={updatingFollow}
                  />
                ) : (
                  <SolidButton
                    title={profile.followsMe ? "Seguir también" : "Seguir"}
                    onPress={handleFollowPress}
                    disabled={updatingFollow}
                    style={styles.followButton}
                  />
                )}
                {relation && (
                  <Text style={[styles.relation, { color: colors.textMuted }]}>
                    {relation}
                  </Text>
                )}
              </View>
            </>
          }
          ListEmptyComponent={
            loading ? null : (
              <EmptyState
                icon={Waves}
                title="No hay publicaciones para mostrar"
                subtitle="Cuando comparta algo que puedas ver, va a aparecer acá"
              />
            )
          }
        />
      )}

      <PostOptionsModal
        post={optionsPost}
        onClose={() => setOptionsPost(null)}
      />
      <CommentsModal
        postId={commentsPostId}
        onClose={() => setCommentsPostId(null)}
        onCommentAdded={countNewComment}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 26,
    letterSpacing: -0.8,
  },
  loading: {
    gap: 16,
    paddingHorizontal: 20,
  },
  list: {
    paddingBottom: 40,
  },
  follow: {
    gap: 12,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  followButton: {
    height: 46,
  },
  relation: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    textAlign: "center",
  },
  post: {
    marginTop: 12,
    paddingHorizontal: 16,
  },
});

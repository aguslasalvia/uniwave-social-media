import { router } from "expo-router";
import { Bell, Plus, Waves } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  CommentsModal,
  CreatePostModal,
  PostCard,
  ThemedText,
} from "@/components";
import { withAlpha } from "@/constants/Colors";
import { Fonts, SHADOW_OFFSET, hardShadow } from "@/constants/Design";
import { postService } from "@/services/postService";
import { useColors } from "@/hooks/useColors";
import { usePostList } from "@/hooks/usePostList";
import { useUserProfile } from "@/hooks/useUserProfile";

export default function HomeScreen() {
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const colors = useColors();
  const profile = useUserProfile();
  const insets = useSafeAreaInsets();

  const { posts, loading, refresh, loadMore, toggleLike, countNewComment } =
    usePostList(postService.fetchPosts);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const handlePostPress = (post: any) => {
    console.log("Post pressed:", post.id);
  };

  const handleAuthorPress = (authorId: string) => {
    if (authorId === profile?.id) {
      router.push("/(tabs)/profile");
    } else {
      router.push({ pathname: "/user/[id]", params: { id: authorId } });
    }
  };

  const handleShare = (postId: string) => {
    console.log("Share pressed for post:", postId);
  };

  const handleCreatePostSubmit = async (postData: FormData) => {
    await postService.createPost(postData);
    // Refresh the feed so the new post appears
    await refresh();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/profile")}
            accessibilityLabel="Ir a mi perfil"
          >
            {profile?.avatar ? (
              <Image
                source={{ uri: profile.avatar }}
                style={[styles.headerAvatar, { borderColor: colors.border }]}
              />
            ) : (
              <View
                style={[
                  styles.headerAvatar,
                  styles.headerAvatarFallback,
                  {
                    backgroundColor: withAlpha(colors.tint, 0.14),
                    borderColor: colors.border,
                  },
                ]}
              >
                <ThemedText
                  style={[styles.headerAvatarInitial, { color: colors.tint }]}
                >
                  {(profile?.fullName || "U").charAt(0).toUpperCase()}
                </ThemedText>
              </View>
            )}
          </TouchableOpacity>
          <ThemedText style={styles.wordmark}>UniWave</ThemedText>
          <TouchableOpacity
            style={styles.headerButton}
            accessibilityLabel="Notificaciones"
          >
            <Bell size={22} color={colors.textMuted} strokeWidth={1.8} />
          </TouchableOpacity>
        </View>

        {/* Feed */}
        <FlatList
          data={posts}
          renderItem={({ item }) => (
            <PostCard
              user={item.user}
              content={item.content}
              likesCount={item.likesCount}
              comments={item.comments}
              likedByMe={item.likedByMe}
              image={item.imageUrl}
              createdAt={item.createdAt}
              onPress={() => handlePostPress(item)}
              onAuthorPress={() => handleAuthorPress(item.user.id)}
              onLike={() => toggleLike(item)}
              onComment={() => setCommentsPostId(item.id)}
              onShare={() => handleShare(item.id)}
            />
          )}
          keyExtractor={(item) => item.id.toString()}
          ItemSeparatorComponent={() => (
            <View
              style={[styles.separator, { backgroundColor: colors.border }]}
            />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.postsList}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.tint}
              colors={[colors.tint]}
              progressBackgroundColor={colors.surface}
            />
          }
          ListEmptyComponent={
            loading ? null : (
              <View style={styles.emptyState}>
                <View
                  style={[
                    styles.emptyStateIcon,
                    { backgroundColor: withAlpha(colors.tint, 0.12) },
                  ]}
                >
                  <Waves size={32} color={colors.tint} strokeWidth={2} />
                </View>
                <ThemedText
                  style={[styles.emptyStateTitle, { color: colors.text }]}
                >
                  Todavía no hay publicaciones
                </ThemedText>
                <ThemedText
                  style={[styles.emptyStateSubtitle, { color: colors.textMuted }]}
                >
                  Sé el primero en compartir algo con tu comunidad
                </ThemedText>
              </View>
            )
          }
        />

        {/* Create post */}
        <Pressable
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: colors.text,
              boxShadow: hardShadow(colors.tint, pressed ? 0 : SHADOW_OFFSET),
              transform: pressed
                ? [{ translateX: SHADOW_OFFSET }, { translateY: SHADOW_OFFSET }]
                : [],
              // Sit 14px above the nav bubble (dock bottom + bubble height).
              bottom: Math.max(insets.bottom, 16) + 16 + 56 + 14,
            },
          ]}
          onPress={() => setShowCreateModal(true)}
          accessibilityRole="button"
          accessibilityLabel="Crear publicación"
        >
          <Plus size={26} color={colors.background} strokeWidth={2.4} />
        </Pressable>

        <CommentsModal
          postId={commentsPostId}
          onClose={() => setCommentsPostId(null)}
          onCommentAdded={countNewComment}
        />

        <CreatePostModal
          visible={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreatePostSubmit}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
  },
  headerAvatarFallback: {
    justifyContent: "center",
    alignItems: "center",
  },
  headerAvatarInitial: {
    fontSize: 16,
    fontWeight: "800",
  },
  headerButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  wordmark: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 18,
    letterSpacing: -0.4,
  },
  postsList: {
    paddingHorizontal: 20,
    paddingBottom: 150,
    flexGrow: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  emptyStateIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyStateTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    marginBottom: 6,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
});

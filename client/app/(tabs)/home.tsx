import { useScrollToTop } from "@react-navigation/native";
import { router, useLocalSearchParams } from "expo-router";
import { Waves } from "lucide-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  CommentsModal,
  EmptyState,
  PostCard,
  PostOptionsModal,
  SkeletonPost,
} from "@/components";
import { Fonts } from "@/constants/Design";
import { Post } from "@/core/Post";
import { useColors } from "@/hooks/useColors";
import { usePostList } from "@/hooks/usePostList";
import { useUserProfile } from "@/hooks/useUserProfile";
import { postService } from "@/services/postService";

const isShortNote = (post?: Post) =>
  !!post && !post.imageUrl?.length && post.content.length <= 80;

/** Pairs short notes that come one after the other, keeping the order. */
const toRows = (posts: Post[]) => {
  const rows: Post[][] = [];
  for (let i = 0; i < posts.length; i++) {
    if (isShortNote(posts[i]) && isShortNote(posts[i + 1])) {
      rows.push([posts[i], posts[++i]]);
    } else {
      rows.push([posts[i]]);
    }
  }
  return rows;
};

export default function HomeScreen() {
  // Changes every time the user publishes from the tab bar
  const { published } = useLocalSearchParams<{ published?: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const profile = useUserProfile();
  const list = useRef<FlatList<Post[]>>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [optionsPost, setOptionsPost] = useState<Post | null>(null);
  const {
    posts,
    loading,
    hasMore,
    refresh,
    loadMore,
    toggleLike,
    countNewComment,
    replacePost,
    removePost,
  } = usePostList(postService.fetchPosts);

  const rows = useMemo(() => toRows(posts), [posts]);

  // Tapping the tab again goes back to the top
  useScrollToTop(list);

  useEffect(() => {
    refresh();
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [published, refresh]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const handleAuthorPress = (authorId: string) => {
    if (authorId === profile?.id) {
      router.push("/(tabs)/profile");
    } else {
      router.push({ pathname: "/user/[id]", params: { id: authorId } });
    }
  };

  const name = profile?.fullName ?? "";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={[styles.wordmark, { color: colors.text }]}>
          UniWave
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile")}
          accessibilityLabel="Ir a mi perfil"
          style={[styles.avatar, { backgroundColor: colors.surface }]}
        >
          {profile?.avatar ? (
            <Image source={{ uri: profile.avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={[styles.initial, { color: colors.tint }]}>
              {name.charAt(0).toUpperCase()}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => row[0].id}
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            {row.map((post) => (
              <View key={post.id} style={styles.cell}>
                <PostCard
                  post={post}
                  compact={row.length > 1}
                  onAuthorPress={() => handleAuthorPress(post.user.id)}
                  onLike={() => toggleLike(post)}
                  onComment={() => setCommentsPostId(post.id)}
                  onMore={
                    post.privacy === "public" || post.user.id === profile?.id
                      ? () => setOptionsPost(post)
                      : undefined
                  }
                />
              </View>
            ))}
          </View>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.posts}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.tint}
            colors={[colors.tint]}
            progressBackgroundColor={colors.surface}
          />
        }
        ListFooterComponent={
          hasMore ? (
            <ActivityIndicator style={styles.loadingMore} color={colors.tint} />
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletons}>
              <SkeletonPost />
              <SkeletonPost withImage />
            </View>
          ) : (
            <EmptyState
              icon={Waves}
              title="Todavía no hay publicaciones"
              subtitle="Sé el primero en compartir algo con tu comunidad"
            />
          )
        }
      />

      <CommentsModal
        postId={commentsPostId}
        onClose={() => setCommentsPostId(null)}
        onCommentAdded={countNewComment}
      />
      <PostOptionsModal
        post={optionsPost}
        onClose={() => setOptionsPost(null)}
        onUpdated={replacePost}
        onDeleted={removePost}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  wordmark: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 25,
    letterSpacing: -0.9,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  initial: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 16,
  },
  posts: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  cell: {
    flex: 1,
  },
  skeletons: {
    gap: 12,
  },
  loadingMore: {
    paddingVertical: 20,
  },
});

import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { CalendarDays, Settings, Share2, Waves } from "lucide-react-native";
import React, { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CommentsModal,
  EditProfileModal,
  EmptyState,
  EventCard,
  EventModal,
  GhostButton,
  PostCard,
  PostOptionsModal,
  ProfileCard,
  SettingsModal,
  SkeletonPost,
  useToast,
} from "@/components";
import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius } from "@/constants/Design";
import { Post } from "@/core/Post";
import { useColors } from "@/hooks/useColors";
import { useEventList } from "@/hooks/useEventList";
import { useOpenProfile } from "@/hooks/useOpenProfile";
import { usePostList } from "@/hooks/usePostList";
import { useUserProfile } from "@/hooks/useUserProfile";
import { eventService } from "@/services/eventService";
import { postService } from "@/services/postService";
import { userService, UserStats } from "@/services/userService";
import { shareProfile } from "@/utils/share";

const TABS = [
  { key: "posts", label: "Publicaciones" },
  { key: "events", label: "Eventos" },
];

export default function ProfileScreen() {
  const [activeTab, setActiveTab] = useState("posts");
  const [editing, setEditing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [stats, setStats] = useState<UserStats>();
  const colors = useColors();
  const { showToast } = useToast();
  const profile = useUserProfile();
  const openProfile = useOpenProfile();

  const userId = profile?.id;
  const fetchPage = useCallback(
    async (before?: string) =>
      userId ? postService.fetchUserPosts(userId, before) : [],
    [userId],
  );
  const {
    posts,
    loading: postsLoading,
    hasMore,
    refresh,
    loadMore,
    toggleLike,
    countNewComment,
    replacePost,
    removePost,
  } = usePostList(fetchPage);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [optionsPost, setOptionsPost] = useState<Post | null>(null);

  const { events, setEvents, toggleAttendance, removeEvent } = useEventList();
  const [eventsLoading, setEventsLoading] = useState(true);
  const [openEventId, setOpenEventId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      setEvents(await eventService.fetchMine());
    } catch {
      showToast("No se pudieron cargar tus eventos", "error");
    }
    setEventsLoading(false);
  }, [setEvents, showToast]);

  // The tab stays mounted, so reload on focus to reflect what changed elsewhere.
  useFocusEffect(
    useCallback(() => {
      userService.getUserStats().then(setStats);
      refresh();
      loadEvents();
    }, [loadEvents, refresh]),
  );

  if (!profile) return null; // logging out

  const handlePostDeleted = (postId: string) => {
    removePost(postId);
    setStats((prev) => prev && { ...prev, posts: prev.posts - 1 });
  };

  const handleAvatarPress = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) return;
      setUploadingAvatar(true);
      await userService.uploadAvatar(result.assets[0].uri);
      showToast("Foto actualizada", "success");
      await refresh(); // the posts show it too
    } catch (error: any) {
      showToast(error.message, "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleShare = async () => {
    if (!(await shareProfile(profile))) {
      showToast("No se pudo compartir desde este dispositivo", "error");
    }
  };

  const openConnections = (list: "followers" | "following") =>
    router.push({
      pathname: "/user/connections",
      params: { id: profile.id, list },
    });

  const openOrganizer = (organizerId: string) => {
    setOpenEventId(null);
    openProfile(organizerId);
  };

  const renderPosts = () => {
    if (postsLoading) {
      return (
        <>
          <SkeletonPost />
          <SkeletonPost withImage />
        </>
      );
    }
    if (!posts.length) {
      return (
        <EmptyState
          icon={Waves}
          title="Todavía no publicaste nada"
          subtitle="Tus publicaciones van a aparecer acá"
        />
      );
    }
    return (
      <>
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onLike={() => toggleLike(post)}
            onComment={() => setCommentsPostId(post.id)}
            onMore={() => setOptionsPost(post)}
          />
        ))}
        {hasMore && <GhostButton title="Ver más" onPress={loadMore} />}
      </>
    );
  };

  const renderEvents = () => {
    if (eventsLoading) return <SkeletonPost withImage />;
    if (!events.length) {
      return (
        <>
          <EmptyState
            icon={CalendarDays}
            title="No tenés eventos próximos"
            subtitle="Acá van a estar los que organices y a los que te anotes"
          />
          <GhostButton
            title="Ver eventos en Explorar"
            onPress={() => router.navigate("/(tabs)/explore")}
          />
        </>
      );
    }
    return events.map((event) => (
      <EventCard
        key={event.id}
        event={event}
        onPress={() => setOpenEventId(event.id)}
        onToggleAttendance={() => toggleAttendance(event)}
      />
    ));
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Perfil</Text>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => setSettingsOpen(true)}
          accessibilityLabel="Ajustes"
        >
          <Settings size={22} color={colors.textMuted} strokeWidth={1.8} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ProfileCard
          fullName={profile.fullName}
          username={profile.username}
          career={profile.career}
          university={profile.university}
          avatar={profile.avatar}
          posts={stats?.posts}
          followers={stats?.followers}
          following={stats?.following}
          onAvatarPress={handleAvatarPress}
          uploadingAvatar={uploadingAvatar}
          onFollowersPress={() => openConnections("followers")}
          onFollowingPress={() => openConnections("following")}
        />

        <View style={styles.actionButtons}>
          <GhostButton
            title="Editar perfil"
            onPress={() => setEditing(true)}
            style={styles.editButton}
          />
          <TouchableOpacity
            style={[
              styles.shareButton,
              { borderColor: withAlpha(colors.tint, 0.25) },
            ]}
            onPress={handleShare}
            accessibilityLabel="Compartir perfil"
          >
            <Share2 size={18} color={colors.text} strokeWidth={1.8} />
          </TouchableOpacity>
        </View>

        {/* The active tab gets the landing's highlighter swipe behind its
            label instead of an underline. */}
        <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
          {TABS.map(({ key, label }) => {
            const active = activeTab === key;
            return (
              <TouchableOpacity
                key={key}
                style={styles.tab}
                onPress={() => setActiveTab(key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <View>
                  {active && (
                    <View
                      style={[
                        styles.tabSwipe,
                        { backgroundColor: withAlpha(colors.tint, 0.35) },
                      ]}
                    />
                  )}
                  <Text
                    style={[
                      styles.tabLabel,
                      active
                        ? { color: colors.text, fontFamily: Fonts.display }
                        : { color: colors.textMuted, fontWeight: "500" },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.list}>
          {activeTab === "posts" ? renderPosts() : renderEvents()}
        </View>
      </ScrollView>

      <CommentsModal
        postId={commentsPostId}
        onClose={() => setCommentsPostId(null)}
        onCommentAdded={countNewComment}
      />
      <PostOptionsModal
        post={optionsPost}
        onClose={() => setOptionsPost(null)}
        onUpdated={replacePost}
        onDeleted={handlePostDeleted}
      />
      <EventModal
        event={events.find((event) => event.id === openEventId) ?? null}
        onClose={() => setOpenEventId(null)}
        onToggleAttendance={toggleAttendance}
        onOrganizerPress={openOrganizer}
        onDeleted={removeEvent}
      />
      <EditProfileModal
        visible={editing}
        onClose={() => setEditing(false)}
        profile={profile}
      />
      <SettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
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
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  headerTitle: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 26,
    letterSpacing: -0.8,
  },
  headerButton: {
    width: 42,
    height: 42,
    marginRight: -10,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingBottom: 30,
  },
  list: {
    gap: 12,
    paddingHorizontal: 16,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  editButton: {
    flex: 1,
    height: 44,
  },
  shareButton: {
    width: 44,
    height: 44,
    borderWidth: 1.5,
    borderRadius: Radius.action,
    justifyContent: "center",
    alignItems: "center",
  },
  tabsRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 11,
  },
  tabLabel: {
    fontSize: 13.5,
  },
  // Marker swipe across the lower half of the active tab label,
  // mirroring the landing's .mark highlight.
  tabSwipe: {
    position: "absolute",
    left: -5,
    right: -6,
    top: "45%",
    bottom: -1,
    borderRadius: 3,
    transform: [{ skewX: "-10deg" }, { rotate: "-0.8deg" }],
  },
});

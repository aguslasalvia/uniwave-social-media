import { useFocusEffect } from "expo-router";
import {
  CalendarDays,
  LogOut,
  Settings,
  Share2,
  Users,
  Waves,
} from "lucide-react-native";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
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
  GhostButton,
  PostCard,
  ProfileCard,
} from "@/components";
import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius } from "@/constants/Design";
import { authService } from "@/services/authService";
import { postService } from "@/services/postService";
import { userService } from "@/services/userService";
import { useColors } from "@/hooks/useColors";
import { usePostList } from "@/hooks/usePostList";
import { useUserProfile } from "@/hooks/useUserProfile";

const profileTabs: { key: string; label: string }[] = [
  { key: "posts", label: "Posts" },
  { key: "events", label: "Eventos" },
  { key: "groups", label: "Grupos" },
];

export default function ProfileScreen() {
  const [activeTab, setActiveTab] = useState("posts");
  const [showEditModal, setShowEditModal] = useState(false);
  const [userStats, setUserStats] = useState({
    posts: 0,
    followers: 0,
    following: 0,
  });
  const [loading, setLoading] = useState(true);
  const colors = useColors();
  const userProfile = useUserProfile();

  const userId = userProfile?.id;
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
  } = usePostList(fetchPage);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);

  // The tab stays mounted, so reload on focus to reflect new posts and follows.
  useFocusEffect(
    useCallback(() => {
      const loadStats = async () => {
        setUserStats(await userService.getUserStats());
        setLoading(false);
      };
      loadStats();
      refresh();
    }, [refresh]),
  );

  // Memoized because the edit form resets whenever it receives a new object.
  const initialData = useMemo(
    () =>
      userProfile && {
        id: userProfile.id,
        name: userProfile.fullName,
        username: userProfile.username,
        email: userProfile.email,
        phone: userProfile.phone,
        dateOfBirth: userProfile.dateOfBirth.split("T")[0],
        university: userProfile.university,
        career: userProfile.career,
      },
    [userProfile],
  );

  const handleOpenEditModal = () => {
    if (userProfile) {
      setShowEditModal(true);
    }
  };

  const handleLogout = () => {
    Alert.alert("Cerrar sesión", "¿Seguro que quieres salir?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Cerrar sesión",
        style: "destructive",
        onPress: () => authService.logout(),
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.text }]}>
              Cargando perfil...
            </Text>
          </View>
        ) : (
          <>
            {/* Header */}
            <View style={styles.header}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                Perfil
              </Text>
              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.headerButton}
                  onPress={handleOpenEditModal}
                  accessibilityLabel="Ajustes"
                >
                  <Settings
                    size={22}
                    color={colors.textMuted}
                    strokeWidth={1.8}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.headerButton}
                  onPress={handleLogout}
                  accessibilityLabel="Cerrar sesión"
                >
                  <LogOut size={22} color={colors.danger} strokeWidth={1.8} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
            >
              <ProfileCard
                fullName={userProfile?.fullName ?? "Cargando..."}
                username={userProfile?.username ?? "usuario"}
                career={userProfile?.career ?? "Carrera"}
                university={userProfile?.university ?? "Universidad"}
                avatar={userProfile?.avatar}
                posts={userStats.posts}
                followers={userStats.followers}
                following={userStats.following}
              />

              {/* Actions */}
              <View style={styles.actionButtons}>
                <GhostButton
                  title="Editar perfil"
                  onPress={handleOpenEditModal}
                  style={styles.editButton}
                />
                <TouchableOpacity
                  style={[
                    styles.shareButton,
                    { borderColor: withAlpha(colors.tint, 0.25) },
                  ]}
                  accessibilityLabel="Compartir perfil"
                >
                  <Share2 size={18} color={colors.text} strokeWidth={1.8} />
                </TouchableOpacity>
              </View>

              {/* Tabs — the active one gets the landing's highlighter
                  swipe behind its label instead of an underline. */}
              <View
                style={[styles.tabsRow, { borderBottomColor: colors.border }]}
              >
                {profileTabs.map(({ key, label }) => {
                  const active = activeTab === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={styles.tab}
                      onPress={() => setActiveTab(key)}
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

              {activeTab === "posts" && (
                <View style={styles.posts}>
                  {posts.map((post, index) => (
                    <React.Fragment key={post.id}>
                      {index > 0 && (
                        <View
                          style={[
                            styles.separator,
                            { backgroundColor: colors.border },
                          ]}
                        />
                      )}
                      <PostCard
                        user={post.user}
                        content={post.content}
                        likesCount={post.likesCount}
                        comments={post.comments}
                        likedByMe={post.likedByMe}
                        image={post.imageUrl}
                        createdAt={post.createdAt}
                        onLike={() => toggleLike(post)}
                        onComment={() => setCommentsPostId(post.id)}
                      />
                    </React.Fragment>
                  ))}
                  {hasMore && (
                    <GhostButton
                      title="Ver más"
                      onPress={loadMore}
                      style={styles.loadMore}
                    />
                  )}
                  {!postsLoading && posts.length === 0 && (
                    <EmptyState
                      icon={Waves}
                      title="Todavía no publicaste nada"
                      subtitle="Tus publicaciones van a aparecer acá"
                    />
                  )}
                </View>
              )}

              {activeTab === "events" && (
                <EmptyState
                  icon={CalendarDays}
                  title="Próximos eventos"
                  subtitle="No tienes eventos programados"
                />
              )}

              {activeTab === "groups" && (
                <EmptyState
                  icon={Users}
                  title="Grupos de estudio"
                  subtitle="No estás en ningún grupo activo"
                />
              )}

              {/* Bottom padding for the floating tab bar */}
              <View style={styles.bottomPadding} />
            </ScrollView>

            <CommentsModal
              postId={commentsPostId}
              onClose={() => setCommentsPostId(null)}
              onCommentAdded={countNewComment}
            />

            {/* Edit profile modal */}
            {initialData && (
              <EditProfileModal
                visible={showEditModal}
                onClose={() => setShowEditModal(false)}
                initialData={initialData}
              />
            )}
          </>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  posts: {
    paddingHorizontal: 20,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  loadMore: {
    marginTop: 12,
  },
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
  headerTitle: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 26,
    letterSpacing: -0.8,
  },
  headerActions: {
    flexDirection: "row",
    marginRight: -10,
  },
  headerButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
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
  bottomPadding: {
    height: 130,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 15,
    fontWeight: "500",
  },
});

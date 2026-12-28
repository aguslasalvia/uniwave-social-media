import {
  Globe,
  Lock,
  LucideIcon,
  Pencil,
  Share2,
  Trash2,
  Users,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GhostButton, SolidButton } from "@/components/ui/buttons";
import { ToastHost, useToast } from "@/components/ui/toast";
import { Fonts, Radius } from "@/constants/Design";
import { Post } from "@/core/Post";
import { useColors } from "@/hooks/useColors";
import { useUserProfile } from "@/hooks/useUserProfile";
import { postService } from "@/services/postService";

const PRIVACIES = [
  { value: "public", label: "Público", icon: Globe },
  { value: "friends", label: "Amigos", icon: Users },
  { value: "private", label: "Privado", icon: Lock },
];

interface PostOptionsModalProps {
  post: Post | null; // null keeps it closed
  onClose: () => void;
  onUpdated?: (post: Post) => void;
  onDeleted?: (postId: string) => void;
}

/** Bottom sheet to share a post, and to edit or delete it if it is own. */
export function PostOptionsModal({
  post,
  onClose,
  onUpdated,
  onDeleted,
}: PostOptionsModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const profile = useUserProfile();
  const { showToast } = useToast();
  const [view, setView] = useState<"menu" | "edit" | "delete">("menu");
  const [content, setContent] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!post) return;
    setView("menu");
    setContent(post.content);
    setPrivacy(post.privacy);
  }, [post]);

  const isOwn = !!post && post.user.id === profile?.id;

  const handleShare = async () => {
    if (!post) return;
    const name = post.user.fullName || post.user.username;
    try {
      await Share.share({ message: `${name} en UniWave: "${post.content}"` });
      onClose();
    } catch (error: any) {
      // On web, closing the share dialog also ends up here
      if (error?.name !== "AbortError") {
        showToast("No se pudo compartir desde este dispositivo", "error");
      }
    }
  };

  const handleSave = async () => {
    if (!post) return;
    const changes = { content: content.trim(), privacy };
    setSaving(true);
    try {
      await postService.updatePost(post.id, changes);
      onUpdated?.({ ...post, ...changes });
      onClose();
    } catch {
      showToast("No se pudo guardar. Probá de nuevo.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!post) return;
    setSaving(true);
    try {
      await postService.deletePost(post.id);
      onDeleted?.(post.id);
      onClose();
      showToast("Publicación borrada", "success");
    } catch {
      showToast("No se pudo borrar. Probá de nuevo.", "error");
    } finally {
      setSaving(false);
    }
  };

  const title = (text: string) => (
    <Text style={[styles.title, { color: colors.text }]}>{text}</Text>
  );

  const option = (
    Icon: LucideIcon,
    label: string,
    onPress: () => void,
    color = colors.text,
  ) => (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Icon size={20} color={color} strokeWidth={2} />
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={post !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* RN's Modal opens its own native layer, so the toast host at the
            app root can't show through it — mount a local one here. */}
        <ToastHost />
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Cerrar"
        />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
        >
          {view === "menu" && (
            <View>
              {/* What was posted for a few must not leave the app */}
              {post?.privacy === "public" &&
                option(Share2, "Compartir", handleShare)}
              {isOwn && option(Pencil, "Editar", () => setView("edit"))}
              {isOwn &&
                option(Trash2, "Borrar", () => setView("delete"), colors.danger)}
            </View>
          )}

          {view === "edit" && (
            <>
              {title("Editar publicación")}
              <TextInput
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                value={content}
                onChangeText={setContent}
                multiline
                textAlignVertical="top"
                accessibilityLabel="Texto de la publicación"
              />
              <View style={styles.privacies}>
                {PRIVACIES.map(({ value, label, icon: Icon }) => {
                  const selected = privacy === value;
                  const color = selected ? colors.background : colors.text;
                  return (
                    <TouchableOpacity
                      key={value}
                      onPress={() => setPrivacy(value)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      style={[
                        styles.privacy,
                        {
                          backgroundColor: selected
                            ? colors.tint
                            : colors.surface,
                          borderColor: selected ? colors.tint : colors.border,
                        },
                      ]}
                    >
                      <Icon size={15} color={color} strokeWidth={2} />
                      <Text style={[styles.privacyLabel, { color }]}>
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <SolidButton
                title="Guardar"
                onPress={handleSave}
                loading={saving}
                disabled={!content.trim()}
                style={styles.button}
              />
            </>
          )}

          {view === "delete" && (
            <>
              {title("¿Borrar esta publicación?")}
              <Text style={[styles.message, { color: colors.textMuted }]}>
                Se borran también sus comentarios y me gusta. No se puede
                deshacer.
              </Text>
              <SolidButton
                title="Borrar"
                onPress={handleDelete}
                loading={saving}
                shadowColor={colors.danger}
                style={styles.button}
              />
              <GhostButton
                title="Cancelar"
                onPress={onClose}
                disabled={saving}
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  sheet: {
    gap: 14,
    borderTopWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 22,
    letterSpacing: -0.6,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  rowLabel: {
    fontFamily: Fonts.display,
    fontSize: 17,
  },
  input: {
    minHeight: 120,
    maxHeight: 220,
    borderWidth: 1.5,
    borderRadius: Radius.action,
    padding: 14,
    fontSize: 16,
    lineHeight: 23,
    // Web: no browser outline
    outlineStyle: "solid",
    outlineWidth: 0,
  },
  privacies: {
    flexDirection: "row",
    gap: 8,
  },
  privacy: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderRadius: Radius.pill,
  },
  privacyLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  button: {
    marginRight: 4, // room for the shadow
  },
});

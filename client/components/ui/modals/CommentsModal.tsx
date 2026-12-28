import { MessageCircle, SendHorizontal } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ModalHeader } from "@/components/ui/modals/ModalHeader";
import { EmptyState } from "@/components/ui/themed";
import { ToastHost, useToast } from "@/components/ui/toast";
import { Fonts, Radius } from "@/constants/Design";
import { Comment } from "@/core/Post";
import { useColors } from "@/hooks/useColors";
import { postService } from "@/services/postService";
import { timeAgo } from "@/utils/time";

interface CommentsModalProps {
  postId: string | null; // null keeps it closed
  onClose: () => void;
  onCommentAdded: (postId: string) => void;
}

export function CommentsModal({
  postId,
  onClose,
  onCommentAdded,
}: CommentsModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!postId) return;
    let active = true;
    setComments([]);
    setContent("");
    setLoading(true);
    postService
      .fetchComments(postId)
      .then((result) => active && setComments(result))
      .catch(
        () => active && showToast("No se pudieron cargar los comentarios", "error"),
      )
      .finally(() => active && setLoading(false));
    // Ignore the response if another post was opened meanwhile
    return () => {
      active = false;
    };
  }, [postId, showToast]);

  const canSend = !!content.trim() && !sending;

  const handleSend = async () => {
    if (!postId) return;
    setSending(true);
    try {
      await postService.addComment(postId, content.trim());
      setContent("");
      onCommentAdded(postId);
      setComments(await postService.fetchComments(postId));
    } catch {
      showToast("No se pudo comentar. Probá de nuevo.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      visible={postId !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* RN's Modal opens its own native layer, so the toast host at the
            app root can't show through it — mount a local one here. */}
        <ToastHost />

        <ModalHeader title="Comentarios" onClose={onClose} />

        <FlatList
          style={styles.container}
          data={comments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <View style={styles.comment}>
              <View style={styles.commentHeader}>
                <Text style={[styles.author, { color: colors.text }]}>
                  {item.user.fullName}
                </Text>
                <Text style={[styles.time, { color: colors.textMuted }]}>
                  · {timeAgo(item.createdAt)}
                </Text>
              </View>
              <Text style={[styles.content, { color: colors.text }]}>
                {item.content}
              </Text>
            </View>
          )}
          ItemSeparatorComponent={() => (
            <View
              style={[styles.separator, { backgroundColor: colors.border }]}
            />
          )}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator style={styles.loading} color={colors.tint} />
            ) : (
              <EmptyState
                icon={MessageCircle}
                title="Todavía no hay comentarios"
                subtitle="Sé el primero en comentar"
              />
            )
          }
        />

        <View
          style={[
            styles.inputRow,
            {
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <TextInput
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            placeholder="Escribí un comentario"
            placeholderTextColor={colors.textMuted}
            value={content}
            onChangeText={setContent}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, { opacity: canSend ? 1 : 0.4 }]}
            onPress={handleSend}
            disabled={!canSend}
            accessibilityLabel="Enviar comentario"
          >
            <SendHorizontal size={22} color={colors.tint} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  loading: {
    marginTop: 48,
  },
  comment: {
    gap: 4,
    paddingVertical: 14,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
  },
  author: {
    fontSize: 14,
    fontWeight: "700",
  },
  time: {
    fontFamily: Fonts.mono,
    fontSize: 11,
  },
  content: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderRadius: Radius.action,
    fontSize: 15,
  },
  sendButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});

import { useCallback, useRef, useState } from "react";

import { useToast } from "@/components/ui/toast";
import { Post, POSTS_PAGE_SIZE } from "@/core/Post";
import { postService } from "@/services/postService";

// Paginated list of posts with likes, shared by the feed and the profiles.
// fetchPage must be stable (module function or useCallback).
export function usePostList(fetchPage: (before?: string) => Promise<Post[]>) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const { showToast } = useToast();

  // Identifies the latest refresh, to discard pages requested before it.
  const version = useRef(0);
  const loadingMore = useRef(false);

  const refresh = useCallback(async () => {
    const current = ++version.current;
    loadingMore.current = false;
    try {
      const page = await fetchPage();
      if (current !== version.current) return;
      setPosts(page);
      setHasMore(page.length === POSTS_PAGE_SIZE);
    } catch {
      if (current !== version.current) return;
      showToast("No se pudieron cargar las publicaciones", "error");
    }
    setLoading(false);
  }, [fetchPage, showToast]);

  const loadMore = async () => {
    if (!hasMore || loadingMore.current) return;
    const current = version.current;
    loadingMore.current = true;
    try {
      const page = await fetchPage(posts[posts.length - 1].cursor);
      if (current !== version.current) return;
      setPosts((prev) => [...prev, ...page]);
      setHasMore(page.length === POSTS_PAGE_SIZE);
    } catch {
      if (current !== version.current) return;
      showToast("No se pudieron cargar más publicaciones", "error");
    }
    loadingMore.current = false;
  };

  const toggleLike = async (post: Post) => {
    const liked = post.likedByMe;
    // Optimistic update, reverted on failure
    replacePost({
      ...post,
      likedByMe: !liked,
      likesCount: post.likesCount + (liked ? -1 : 1),
    });
    try {
      if (liked) {
        await postService.unlikePost(post.id);
      } else {
        await postService.likePost(post.id);
      }
    } catch {
      replacePost(post);
    }
  };

  const countNewComment = (postId: string) =>
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: p.comments + 1 } : p,
      ),
    );

  const replacePost = (post: Post) =>
    setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));

  const removePost = (postId: string) =>
    setPosts((prev) => prev.filter((p) => p.id !== postId));

  return {
    posts,
    loading,
    hasMore,
    refresh,
    loadMore,
    toggleLike,
    countNewComment,
    replacePost,
    removePost,
  };
}

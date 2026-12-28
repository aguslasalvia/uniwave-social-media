import { Comment, Post } from "@/core/Post";
import api from "@/utils/api";
import { getErrorMessage } from "@/utils/errors";

export const postService = {
  // Pass the cursor of the last post received to get the next page.
  fetchPosts: async (before?: string): Promise<Post[]> => {
    const response = await api.get("/posts/latest", { params: { before } });
    return response.data ?? [];
  },

  fetchUserPosts: async (userId: string, before?: string): Promise<Post[]> => {
    const response = await api.get("/posts/user", {
      params: { id: userId, before },
    });
    return response.data ?? [];
  },

  // postData is a FormData instance built by CreatePostModal (multipart).
  createPost: async (postData: FormData) => {
    try {
      await api.post("/posts/create", postData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          {
            413: "La imagen no puede superar los 10 MB",
            415: "Solo se aceptan imágenes JPEG, PNG o WebP",
          },
          "No se pudo publicar. Probá de nuevo.",
        ),
      );
    }
  },

  likePost: async (postId: string) => {
    const response = await api.post("/posts/like", { post_id: postId });
    return response.status === 200;
  },

  unlikePost: async (postId: string) => {
    const response = await api.delete("/posts/dislike", {
      data: { post_id: postId },
    });
    return response.status === 200;
  },

  deletePost: async (postId: string) => {
    const response = await api.delete("/posts/delete", {
      data: { post_id: postId },
    });
    return response.status === 200;
  },

  updatePost: async (
    postId: string,
    data: { content?: string; privacy?: string },
  ) => {
    const response = await api.put("/posts/update", {
      post_id: postId,
      ...data,
    });
    return response.status === 200;
  },

  fetchComments: async (postId: string): Promise<Comment[]> => {
    const response = await api.get(`/comments/?postId=${postId}`);
    return response.data ?? [];
  },

  addComment: async (postId: string, content: string) => {
    const response = await api.post("/comments/create", {
      postId,
      content,
    });
    return response.status === 201;
  },
};

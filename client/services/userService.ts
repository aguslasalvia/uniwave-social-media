import { applyThemedColors } from "@/constants/Colors";
import { PublicProfile, UserProfile, UserSummary } from "@/core/User";
import { setUserProfile } from "@/hooks/useUserProfile";
import api from "@/utils/api";
import { getErrorMessage } from "@/utils/errors";
import { storage } from "@/utils/storage";

const USER_PROFILE_KEY = "user_profile";

export interface UserStats {
  posts: number;
  followers: number;
  following: number;
}

export const userService = {
  async getUserProfile(): Promise<UserProfile | null> {
    try {
      const profileData = await storage.getItem(USER_PROFILE_KEY);
      if (profileData) {
        return JSON.parse(profileData);
      }
      return null;
    } catch (error) {
      console.error("Error getting user profile:", error);
      return null;
    }
  },

  // A new email is not applied until its owner confirms it: it comes back as
  // pendingEmail and the profile keeps the current one.
  async updateUserProfile(
    updateForm: object,
  ): Promise<{ pendingEmail?: string }> {
    try {
      const response = await api.patch("/user/update", updateForm);
      const { user, theme } = response.data;
      // Comes when the university changed: the app takes its colors
      if (theme) {
        await storage.setItem("theme", JSON.stringify(theme));
        applyThemedColors(theme.light, theme.dark);
      }
      await setUserProfile(user);
      return { pendingEmail: response.data.pendingEmail };
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          {
            400: "Revisá los datos y la contraseña actual",
            409: "Ya existe una cuenta con ese correo",
            429: "Pediste demasiados cambios de correo. Probá más tarde.",
            502: "No pudimos mandar el mail de confirmación. No se guardó nada.",
          },
          "No se pudo actualizar. Por favor reintentá más tarde",
        ),
      );
    }
  },

  async getUserStats(): Promise<UserStats> {
    try {
      const response = await api.get("/user/stats");
      if (response.status === 200 && response.data) {
        return response.data as UserStats;
      }
    } catch (err) {
      console.error("Error getting user stats:", err);
    }
    return { posts: 0, followers: 0, following: 0 };
  },

  async getPublicProfile(userId: string): Promise<PublicProfile> {
    const response = await api.get("/user/profile", { params: { id: userId } });
    return response.data;
  },

  async search(query: string): Promise<UserSummary[]> {
    const response = await api.get("/user/search", { params: { q: query } });
    return response.data ?? [];
  },

  async getSuggested(): Promise<UserSummary[]> {
    const response = await api.get("/user/suggested");
    return response.data ?? [];
  },

  async follow(userId: string) {
    await api.post("/user/follow", { user_id: userId });
  },

  async unfollow(userId: string) {
    await api.delete("/user/unfollow", { data: { user_id: userId } });
  },

  async getFollowers(userId: string): Promise<UserSummary[]> {
    const response = await api.get("/user/followers", {
      params: { id: userId },
    });
    return response.data ?? [];
  },

  async getFollowing(userId: string): Promise<UserSummary[]> {
    const response = await api.get("/user/following", {
      params: { id: userId },
    });
    return response.data ?? [];
  },

  async uploadAvatar(uri: string) {
    const formData = new FormData();
    formData.append("avatar", {
      uri,
      type: "image/jpeg",
      name: "avatar.jpg",
    } as any);

    try {
      const response = await api.post("/user/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await setUserProfile(response.data.user);
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          {
            413: "La foto es demasiado pesada",
            415: "Solo se aceptan imágenes JPEG, PNG o WebP",
          },
          "No se pudo cambiar la foto. Probá de nuevo.",
        ),
      );
    }
  },
};

import { router } from "expo-router";

import { useUserProfile } from "@/hooks/useUserProfile";

/** Opens anyone's profile: the own one has its own tab. */
export function useOpenProfile() {
  const profile = useUserProfile();

  return (userId: string) => {
    if (userId === profile?.id) {
      router.navigate("/(tabs)/profile");
    } else {
      router.push({ pathname: "/user/[id]", params: { id: userId } });
    }
  };
}

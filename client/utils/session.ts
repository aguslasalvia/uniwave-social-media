import { router } from "expo-router";

import { applyDefaultTheme } from "@/constants/Colors";
import { setUserProfile } from "@/hooks/useUserProfile";
import { storage } from "@/utils/storage";

// Forgets the logged-in user and goes back to the login screen.
export async function endSession() {
  await storage.clear();
  await setUserProfile(null);
  applyDefaultTheme();
  router.replace("/");
}

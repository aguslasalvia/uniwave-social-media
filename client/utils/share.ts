import { Share } from "react-native";

import { shortUniversity } from "@/utils/university";

interface SharedProfile {
  fullName: string;
  username: string;
  career: string;
  university: string;
}

/** Opens the share dialog. Returns whether the device could show it. */
export async function shareText(message: string): Promise<boolean> {
  try {
    await Share.share({ message });
    return true;
  } catch (error: any) {
    // On web, closing the dialog also ends up here
    return error?.name === "AbortError";
  }
}

export const shareProfile = (profile: SharedProfile) =>
  shareText(
    `${profile.fullName} (@${profile.username}) está en UniWave: ${profile.career}, ${shortUniversity(profile.university)}`,
  );

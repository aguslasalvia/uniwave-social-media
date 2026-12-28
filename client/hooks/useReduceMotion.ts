import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** System reduce-motion setting. It is null until the system answers. */
export function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return reduceMotion;
}

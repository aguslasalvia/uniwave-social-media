import { useEffect } from "react";
import {
  Easing,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

export const CREST_HEIGHT = 90;

// Shared with the title, which changes color exactly along this wave.
export const FRONT_WAVE = { amplitude: 56, baseline: 45 };

/**
 * Two-screen-wide sine curve starting at (x, y) and closed with a straight
 * line at `edgeY`: below the curve for the water, above it for the sky.
 */
export function wavePath(
  width: number,
  amplitude: number,
  x: number,
  y: number,
  edgeY: number,
) {
  "worklet";
  const half = width / 2;
  // First curve sets the control point; each `t` mirrors it, producing a
  // continuous sine. Four half-periods span exactly 2x the screen width,
  // so moving it by -width loops seamlessly.
  return (
    `M${x} ${y} q ${half / 2} ${-amplitude} ${half} 0` +
    ` t ${half} 0 t ${half} 0 t ${half} 0` +
    ` L ${x + width * 2} ${edgeY} L ${x} ${edgeY} Z`
  );
}

/** Goes from 0 to 1 over and over. */
export function useLoop(duration: number) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration, easing: Easing.linear }),
      -1,
    );
  }, [duration, progress]);

  return progress;
}

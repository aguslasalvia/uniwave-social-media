import React, { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { Radius } from "@/constants/Design";

import { TideTitle } from "./TideTitle";
import { CREST_HEIGHT, FRONT_WAVE, useLoop, wavePath } from "./wave";

// Extra water below the screen, so the springs never uncover the bottom.
const OVERFLOW = 300;

/** Top edge of a layer. Each one has its own spring, so they drift apart. */
function useWaterLine(level: number, stiffness: number) {
  const { height } = useWindowDimensions();
  const y = useSharedValue(height);

  useEffect(() => {
    y.value = withSpring(height - level, { stiffness, damping: 11, mass: 1 });
  }, [height, level, stiffness, y]);

  return y;
}

interface TideLayerProps {
  y: SharedValue<number>;
  children: React.ReactNode;
}

function TideLayer({ y, children }: TideLayerProps) {
  const { height } = useWindowDimensions();
  const position = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.View
      style={[styles.layer, { height: height + OVERFLOW }, position]}
    >
      {children}
    </Animated.View>
  );
}

interface WaveProps {
  color: string;
  opacity?: number; // of the whole wave, so its two parts can overlap
  amplitude: number;
  baseline: number;
  phase: SharedValue<number>;
}

function Wave({ color, opacity = 1, amplitude, baseline, phase }: WaveProps) {
  const { width } = useWindowDimensions();
  const position = useAnimatedStyle(() => ({
    transform: [{ translateX: -phase.value * width }],
  }));

  return (
    <Animated.View style={[styles.wave, { width: width * 2, opacity }, position]}>
      <Svg width={width * 2} height={CREST_HEIGHT}>
        <Path
          d={wavePath(width, amplitude, 0, baseline, CREST_HEIGHT)}
          fill={color}
        />
      </Svg>
      <View style={[styles.water, { backgroundColor: color }]} />
    </Animated.View>
  );
}

// Spread across the water, each with its own rhythm.
const BUBBLES = [
  { left: "7%", size: 10, duration: 7000, delay: 400 },
  { left: "19%", size: 20, duration: 9500, delay: 2600 },
  { left: "38%", size: 8, duration: 6200, delay: 1500 },
  { left: "56%", size: 14, duration: 8200, delay: 3800 },
  { left: "72%", size: 24, duration: 10500, delay: 900 },
  { left: "90%", size: 12, duration: 7600, delay: 2100 },
] as const;

interface BubbleProps {
  bubble: (typeof BUBBLES)[number];
  depth: number;
}

function Bubble({ bubble, depth }: BubbleProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      bubble.delay,
      withRepeat(
        withTiming(1, { duration: bubble.duration, easing: Easing.linear }),
        -1,
      ),
    );
  }, [bubble, progress]);

  const position = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.1, 0.85, 1], [0, 0.5, 0.5, 0]),
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [depth, 60]) },
      { translateX: 9 * Math.sin(2 * Math.PI * progress.value) },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.bubble,
        { left: bubble.left, width: bubble.size, height: bubble.size },
        position,
      ]}
    />
  );
}

interface TideProps {
  color: string;
  level: number; // height of the water, from the bottom of the screen
  title: { fontSize: number; bottom: number } | null;
  // Rides the front wave, drawn behind it. Position it from its top edge.
  children?: React.ReactNode;
}

/**
 * The UniWave login signature: a sea that fills the screen up to `level` and
 * flows to the new height whenever it changes, with the name standing in it.
 */
export function Tide({ color, level, title, children }: TideProps) {
  const farY = useWaterLine(level + 34, 26);
  const middleY = useWaterLine(level + 14, 38);
  const frontY = useWaterLine(level, 52);
  const farPhase = useLoop(17000);
  const middlePhase = useLoop(11000);
  const frontPhase = useLoop(7500);
  const deepPhase = useLoop(14000);

  return (
    <View
      pointerEvents="none"
      style={styles.container}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <TideLayer y={farY}>
        <Wave
          color={color}
          opacity={0.25}
          amplitude={44}
          baseline={40}
          phase={farPhase}
        />
      </TideLayer>
      <TideLayer y={middleY}>
        <Wave
          color={color}
          opacity={0.45}
          amplitude={54}
          baseline={44}
          phase={middlePhase}
        />
      </TideLayer>
      <TideLayer y={frontY}>
        {children}
        <Wave color={color} {...FRONT_WAVE} phase={frontPhase} />
        <View style={[styles.deepWater, { top: level * 0.5 }]}>
          <Wave
            color="#000000"
            opacity={0.08}
            amplitude={50}
            baseline={40}
            phase={deepPhase}
          />
        </View>
        {BUBBLES.map((bubble) => (
          <Bubble key={bubble.left} bubble={bubble} depth={level} />
        ))}
      </TideLayer>

      {title && <TideTitle {...title} waterY={frontY} phase={frontPhase} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  layer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  wave: {
    flex: 1,
  },
  water: {
    flex: 1,
    marginTop: -1, // hides the seam with the crest
  },
  deepWater: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  bubble: {
    position: "absolute",
    top: 0,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: "#ffffff",
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
});

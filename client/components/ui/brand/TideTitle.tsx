import React, { useEffect } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, {
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, Path, Text } from "react-native-svg";

import { Fonts } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";

import { FRONT_WAVE, wavePath } from "./wave";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const LINES = ["Uni", "Wave"];
const PADDING = 16;
const MARGIN_LEFT = 24;

export const tideTitleHeight = (fontSize: number) =>
  fontSize * 1.56 + PADDING * 2;

interface TideTitleProps {
  fontSize: number;
  bottom: number; // from the bottom of the screen
  waterY: SharedValue<number>;
  phase: SharedValue<number>;
}

/**
 * "Uni Wave" standing in the water. It is drawn twice, in the color for the
 * sky and in the one for the water, each clipped by the front wave: the
 * letters change color right where the wave touches them.
 */
export function TideTitle({ fontSize, bottom, waterY, phase }: TideTitleProps) {
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const boxHeight = tideTitleHeight(fontSize);
  const restingTop = height - bottom - boxHeight;
  const top = useSharedValue(restingTop);
  const opacity = useSharedValue(0);

  // It only moves to make room for the keyboard
  useEffect(() => {
    top.value = withSpring(restingTop, { stiffness: 60, damping: 16, mass: 1 });
  }, [restingTop, top]);

  useEffect(() => {
    opacity.value = withDelay(250, withTiming(1, { duration: 600 }));
  }, [opacity]);

  const position = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: top.value }],
  }));

  // The shared values must be read right here: Reanimated does not track the
  // ones used inside a helper.
  const sky = useAnimatedProps(() => ({
    d: wavePath(
      width,
      FRONT_WAVE.amplitude,
      -phase.value * width,
      waterY.value + FRONT_WAVE.baseline - top.value,
      -height,
    ),
  }));
  const water = useAnimatedProps(() => ({
    d: wavePath(
      width,
      FRONT_WAVE.amplitude,
      -phase.value * width,
      waterY.value + FRONT_WAVE.baseline - top.value,
      height * 2,
    ),
  }));

  const title = (color: string) =>
    LINES.map((line, i) => (
      <Text
        key={line}
        x={MARGIN_LEFT}
        y={PADDING + fontSize * (0.7 + i * 0.86)}
        fontFamily={Fonts.displayHeavy}
        fontSize={fontSize}
        letterSpacing={fontSize * -0.04}
        fill={color}
      >
        {line}
      </Text>
    ));

  return (
    <Animated.View style={[styles.container, position]}>
      <Svg width={width} height={boxHeight}>
        <Defs>
          <ClipPath id="tide-sky">
            <AnimatedPath animatedProps={sky} />
          </ClipPath>
          <ClipPath id="tide-water">
            <AnimatedPath animatedProps={water} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#tide-sky)">{title(colors.text)}</G>
        <G clipPath="url(#tide-water)">{title(colors.background)}</G>
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
  },
});

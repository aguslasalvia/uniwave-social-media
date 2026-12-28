import React, { useEffect, useRef } from "react";
import { Animated, StyleProp, ViewStyle } from "react-native";

import { useReduceMotion } from "@/hooks/useReduceMotion";

const VARIANTS = {
  // Slides up into place
  rise: { from: { translateY: 22, scale: 1 }, damping: 18, stiffness: 140 },
  // Grows with a bounce
  pop: { from: { translateY: 0, scale: 0.3 }, damping: 9, stiffness: 150 },
  // Falls onto the page like a rubber stamp
  stamp: { from: { translateY: 0, scale: 1.9 }, damping: 16, stiffness: 320 },
};

interface RevealProps {
  children: React.ReactNode;
  variant?: keyof typeof VARIANTS;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/** Entrance animation. Stagger several of them with `delay`. */
export function Reveal({
  children,
  variant = "rise",
  delay = 0,
  style,
}: RevealProps) {
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const { from, damping, stiffness } = VARIANTS[variant];

  useEffect(() => {
    if (reduceMotion === null) return;
    if (reduceMotion) {
      progress.setValue(1);
      opacity.setValue(1);
      return;
    }
    const entrance = Animated.parallel([
      Animated.spring(progress, {
        toValue: 1,
        delay,
        damping,
        stiffness,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        delay,
        duration: 220,
        useNativeDriver: true,
      }),
    ]);
    entrance.start();
    return () => entrance.stop();
  }, [damping, delay, opacity, progress, reduceMotion, stiffness]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [from.translateY, 0],
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [from.scale, 1],
  });

  return (
    <Animated.View
      style={[style, { opacity, transform: [{ translateY }, { scale }] }]}
    >
      {children}
    </Animated.View>
  );
}

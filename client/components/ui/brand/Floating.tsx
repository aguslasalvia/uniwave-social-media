import React, { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

import { useReduceMotion } from "@/hooks/useReduceMotion";

/** Bobs its content gently, like something floating on the waves. */
export function Floating({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion !== false) return;
    const moveTo = (toValue: number) =>
      Animated.timing(progress, {
        toValue,
        duration: 2200,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([moveTo(1), moveTo(0)]));
    loop.start();
    return () => loop.stop();
  }, [progress, reduceMotion]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["-2deg", "2deg"],
  });

  return (
    <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>
      {children}
    </Animated.View>
  );
}

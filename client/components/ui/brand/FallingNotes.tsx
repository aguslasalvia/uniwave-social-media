import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { withAlpha } from "@/constants/Colors";
import { Fonts, Radius, hardShadow } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { useReduceMotion } from "@/hooks/useReduceMotion";

const NOTES = [
  "¿Quién tiene los apuntes de Cálculo 2?",
  "Armamos grupo para el parcial del jueves",
  "¿Alguien para almorzar en la cantina?",
  "Perdí un termo verde en el salón 12 😭",
  "¡Salvé el examen! 🎉",
  "¿Qué electiva me recomiendan?",
];

// Where each note hangs and how long it stays before falling.
const SLOTS = [
  { left: "0%", top: "14%", rotate: "-4deg", delay: 1100, stay: 4200 },
  { left: "36%", top: "56%", rotate: "3deg", delay: 1700, stay: 6400 },
] as const;

const NOTE_HEIGHT = 62;

interface NoteProps {
  text: string;
  slot: (typeof SLOTS)[number];
  delay: number;
  onGone: () => void;
}

function Note({ text, slot, delay, onGone }: NoteProps) {
  const colors = useColors();
  const { height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const entrance = useRef(new Animated.Value(0)).current;
  const fall = useRef(new Animated.Value(0)).current;
  const onGoneRef = useRef(onGone);
  onGoneRef.current = onGone;

  useEffect(() => {
    if (reduceMotion === null) return;
    if (reduceMotion) {
      entrance.setValue(1);
      return;
    }
    const life = Animated.sequence([
      Animated.spring(entrance, {
        toValue: 1,
        delay,
        damping: 12,
        stiffness: 190,
        useNativeDriver: true,
      }),
      Animated.timing(fall, {
        toValue: 1,
        delay: slot.stay,
        duration: 1300,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]);
    life.start(({ finished }) => finished && onGoneRef.current());
    return () => life.stop();
  }, [delay, entrance, fall, reduceMotion, slot]);

  return (
    <Animated.View
      style={[
        styles.note,
        {
          left: slot.left,
          top: slot.top,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          boxShadow: hardShadow(withAlpha(colors.tint, 0.55)),
          opacity: entrance,
          transform: [
            {
              translateY: fall.interpolate({
                inputRange: [0, 1],
                outputRange: [0, height],
              }),
            },
            { rotate: slot.rotate },
            {
              rotate: fall.interpolate({
                inputRange: [0, 1],
                outputRange: ["0deg", "50deg"],
              }),
            },
            {
              scale: entrance.interpolate({
                inputRange: [0, 1],
                outputRange: [1.5, 1],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={[styles.text, { color: colors.text }]} numberOfLines={2}>
        {text}
      </Text>
    </Animated.View>
  );
}

/**
 * Notice-board notes, like the posts of the feed. Each one hangs for a while
 * and falls into the sea, and another takes its place. Fills its parent and
 * shows only the notes that fit.
 */
export function FallingNotes() {
  const [room, setRoom] = useState(0);
  // Notes shown so far in each slot
  const [turns, setTurns] = useState([0, 0]);

  const slots = SLOTS.slice(0, Math.floor(room / (NOTE_HEIGHT + 14)));

  return (
    <View
      style={styles.container}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(event) => setRoom(event.nativeEvent.layout.height)}
    >
      {slots.map((slot, i) => (
        <Note
          key={`${i}-${turns[i]}`}
          text={NOTES[(turns[i] * SLOTS.length + i) % NOTES.length]}
          slot={slot}
          delay={turns[i] ? 300 : slot.delay}
          onGone={() =>
            setTurns((prev) => prev.map((n, j) => (j === i ? n + 1 : n)))
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  note: {
    position: "absolute",
    width: "62%",
    maxWidth: 260,
    borderWidth: 1,
    borderRadius: Radius.stamp,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  text: {
    fontFamily: Fonts.display,
    fontSize: 14,
    lineHeight: 19,
  },
});

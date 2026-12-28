import { Clock } from "lucide-react-native";
import React, { useState } from "react";
import { StyleProp, ViewStyle } from "react-native";

import { FormInput } from "./FormInput";

interface TypedTimeInputProps {
  placeholder: string;
  value: string; // HH:MM, empty while the time is incomplete or invalid
  onChangeText: (value: string) => void;
  style?: StyleProp<ViewStyle>;
}

/** Time typed as HH:MM, in 24 hours. */
export function TypedTimeInput({
  placeholder,
  value,
  onChangeText,
  style,
}: TypedTimeInputProps) {
  const [text, setText] = useState(value);

  const handleChange = (typed: string) => {
    const digits = typed.replace(/\D/g, "").slice(0, 4);
    const masked = [digits.slice(0, 2), digits.slice(2)]
      .filter(Boolean)
      .join(":");
    setText(masked);
    onChangeText(/^([01]\d|2[0-3]):[0-5]\d$/.test(masked) ? masked : "");
  };

  return (
    <FormInput
      placeholder={placeholder}
      value={text}
      onChangeText={handleChange}
      icon={Clock}
      keyboardType="numeric"
      maxLength={5}
      showLabel
      valid={!!value}
      style={style}
    />
  );
}

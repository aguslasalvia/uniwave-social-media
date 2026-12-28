import { CalendarDays } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { StyleProp, ViewStyle } from "react-native";

import { FormInput } from "./FormInput";

interface TypedDateInputProps {
  placeholder: string;
  value: string; // YYYY-MM-DD, empty while the date is incomplete or invalid
  onChangeText: (value: string) => void;
  style?: StyleProp<ViewStyle>;
  editable?: boolean;
  showLabel?: boolean;
  valid?: boolean;
}

const toDisplay = (value: string) => value.split("-").reverse().join("/");

/** Adds the slashes while typing: 12032001 -> 12/03/2001. */
const mask = (text: string) => {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("/");
};

/** YYYY-MM-DD if the text is a real past date, or an empty string. */
const parse = (text: string) => {
  const [day, month, year] = text.split("/").map(Number);
  if (text.length !== 10 || year < 1900) return "";
  const date = new Date(year, month - 1, day);
  const exists = date.getMonth() === month - 1 && date.getDate() === day;
  if (!exists || date > new Date()) return "";
  return text.split("/").reverse().join("-");
};

/** Date typed as DD/MM/AAAA. */
export function TypedDateInput({
  placeholder,
  value,
  onChangeText,
  ...inputProps
}: TypedDateInputProps) {
  const [text, setText] = useState(toDisplay(value));

  useEffect(() => {
    if (value) setText(toDisplay(value));
  }, [value]);

  const handleChange = (typed: string) => {
    const masked = mask(typed);
    setText(masked);
    onChangeText(parse(masked));
  };

  return (
    <FormInput
      {...inputProps}
      placeholder={placeholder}
      value={text}
      onChangeText={handleChange}
      icon={CalendarDays}
      keyboardType="numeric"
      maxLength={10}
    />
  );
}

import { Check, Eye, EyeOff, LucideIcon } from "lucide-react-native";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Fonts, Radius } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";

interface FormInputProps {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  icon: LucideIcon;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;
  style?: any;
  editable?: boolean;
  showLabel?: boolean; // keeps the placeholder visible above the value
  valid?: boolean; // shows a check
  maxLength?: number;
  onSubmitEditing?: () => void;
  onFocusChange?: (focused: boolean) => void;
}

export function FormInput({
  placeholder,
  value,
  onChangeText,
  icon: Icon,
  secureTextEntry = false,
  keyboardType = "default",
  autoCapitalize = "none",
  autoCorrect = false,
  style,
  editable = true,
  showLabel = false,
  valid = false,
  maxLength,
  onSubmitEditing,
  onFocusChange,
}: FormInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);
  const colors = useColors();

  const handleFocusChange = (isFocused: boolean) => {
    setFocused(isFocused);
    onFocusChange?.(isFocused);
  };

  const isPassword = secureTextEntry;
  const labeled = showLabel && !!value;
  const EyeToggle = showPassword ? Eye : EyeOff;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: focused ? colors.tint : colors.border,
        },
        style,
      ]}
    >
      <Icon
        size={19}
        color={focused ? colors.tint : colors.textMuted}
        strokeWidth={2}
      />
      {labeled && (
        <Text style={[styles.label, { color: colors.textMuted }]}>
          {placeholder}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          labeled && styles.labeledInput,
          { color: colors.text },
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => handleFocusChange(true)}
        onBlur={() => handleFocusChange(false)}
        secureTextEntry={isPassword ? !showPassword : false}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        editable={editable}
        maxLength={maxLength}
        accessibilityLabel={placeholder}
        onSubmitEditing={onSubmitEditing}
      />
      {valid && <Check size={18} color={colors.tint} strokeWidth={3} />}
      {isPassword && (
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setShowPassword(!showPassword)}
          accessibilityLabel={
            showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
          }
        >
          <EyeToggle size={19} color={colors.textMuted} strokeWidth={2} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    borderRadius: Radius.action,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    gap: 12,
  },
  input: {
    flex: 1,
    minWidth: 0, // web: lets it shrink in narrow fields
    height: "100%",
    fontSize: 15,
    fontWeight: "500",
    // Web: the container already shows the focus
    outlineStyle: "solid",
    outlineWidth: 0,
  },
  labeledInput: {
    paddingTop: 16,
  },
  label: {
    position: "absolute",
    top: 7,
    left: 47,
    fontFamily: Fonts.mono,
    fontSize: 10,
  },
  eyeButton: {
    padding: 4,
  },
});

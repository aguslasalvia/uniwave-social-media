import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { router, Tabs } from "expo-router";
import {
  Compass,
  House,
  LucideIcon,
  Plus,
  UserRound,
} from "lucide-react-native";
import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CreatePostModal } from "@/components";
import { Fonts, SHADOW_OFFSET, hardShadow } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { postService } from "@/services/postService";

const TAB_META: Record<string, { icon: LucideIcon; label: string }> = {
  home: { icon: House, label: "Inicio" },
  explore: { icon: Compass, label: "Explorar" },
  profile: { icon: UserRound, label: "Perfil" },
};

/** Bottom bar with the tabs and, among them, the button to post. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [creating, setCreating] = useState(false);

  const handleTabPress = (key: string, name: string, focused: boolean) => {
    const event = navigation.emit({
      type: "tabPress",
      target: key,
      canPreventDefault: true,
    });
    if (!focused && !event.defaultPrevented) navigation.navigate(name);
  };

  const handleCreate = async (postData: FormData) => {
    await postService.createPost(postData);
    // A new value makes the feed reload and show the post
    router.navigate({
      pathname: "/(tabs)/home",
      params: { published: Date.now().toString() },
    });
  };

  const tabs = state.routes.map((route, index) => {
    const { icon: Icon, label } = TAB_META[route.name];
    const focused = state.index === index;
    const color = focused ? colors.tint : colors.textMuted;
    return (
      <TouchableOpacity
        key={route.key}
        style={styles.tab}
        onPress={() => handleTabPress(route.key, route.name, focused)}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
      >
        <Icon size={23} color={color} strokeWidth={focused ? 2.5 : 1.9} />
        <Text style={[styles.label, { color }]}>{label}</Text>
      </TouchableOpacity>
    );
  });

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {tabs.slice(0, 2)}
      <View style={styles.tab}>
        <Pressable
          onPress={() => setCreating(true)}
          accessibilityRole="button"
          accessibilityLabel="Crear publicación"
          style={({ pressed }) => [
            styles.create,
            {
              backgroundColor: colors.text,
              boxShadow: hardShadow(colors.tint, pressed ? 0 : SHADOW_OFFSET),
              transform: pressed
                ? [{ translateX: SHADOW_OFFSET }, { translateY: SHADOW_OFFSET }]
                : [],
            },
          ]}
        >
          <Plus size={26} color={colors.background} strokeWidth={2.6} />
        </Pressable>
      </View>
      {tabs.slice(2)}

      <CreatePostModal
        visible={creating}
        onClose={() => setCreating(false)}
        onCreate={handleCreate}
      />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" options={{ title: "Inicio" }} />
      <Tabs.Screen name="explore" options={{ title: "Explorar" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minHeight: 50,
  },
  label: {
    fontFamily: Fonts.display,
    fontSize: 11.5,
  },
  create: {
    width: 50,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});

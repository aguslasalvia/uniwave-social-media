import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Users } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState, PersonRow, SkeletonRow } from "@/components";
import { Fonts } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { useOpenProfile } from "@/hooks/useOpenProfile";
import { usePeopleList } from "@/hooks/usePeopleList";
import { useUserProfile } from "@/hooks/useUserProfile";
import { userService } from "@/services/userService";

const LISTS = {
  followers: {
    title: "Seguidores",
    empty: "Todavía no hay seguidores",
    fetch: userService.getFollowers,
  },
  following: {
    title: "Siguiendo",
    empty: "Todavía no sigue a nadie",
    fetch: userService.getFollowing,
  },
};

/** The followers of a user, or the people they follow. */
export default function ConnectionsScreen() {
  const { id, list } = useLocalSearchParams<{
    id: string;
    list: keyof typeof LISTS;
  }>();
  const { title, empty, fetch } = LISTS[list] ?? LISTS.followers;
  const colors = useColors();
  const profile = useUserProfile();
  const openProfile = useOpenProfile();
  const { people, setPeople, toggleFollow } = usePeopleList();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );

  useEffect(() => {
    fetch(id)
      .then((found) => {
        setPeople(found);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
  }, [fetch, id, setPeople]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          accessibilityLabel="Volver"
        >
          <ArrowLeft size={22} color={colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      </View>

      <FlatList
        data={people}
        keyExtractor={(person) => person.id}
        renderItem={({ item }) => (
          <PersonRow
            person={item}
            onPress={() => openProfile(item.id)}
            onToggleFollow={
              item.id === profile?.id ? undefined : () => toggleFollow(item)
            }
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          status === "loading" ? (
            <View style={styles.loading}>
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </View>
          ) : (
            <EmptyState
              icon={Users}
              title={status === "failed" ? "No pudimos cargar la lista" : empty}
              subtitle={
                status === "failed"
                  ? "Revisá la conexión y probá de nuevo"
                  : "En Explorar hay gente para conocer"
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 26,
    letterSpacing: -0.8,
  },
  list: {
    flexGrow: 1,
    gap: 16,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  loading: {
    gap: 16,
  },
});

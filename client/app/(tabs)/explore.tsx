import { router, useFocusEffect } from "expo-router";
import { CalendarPlus, SearchX } from "lucide-react-native";
import React, { useCallback, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CreateEventModal,
  EmptyState,
  EventCard,
  EventModal,
  GhostButton,
  PersonRow,
  SearchBar,
  SkeletonRow,
} from "@/components";
import { Fonts } from "@/constants/Design";
import { useColors } from "@/hooks/useColors";
import { useExplore } from "@/hooks/useExplore";
import { useUserProfile } from "@/hooks/useUserProfile";

export default function ExploreScreen() {
  const colors = useColors();
  const profile = useUserProfile();
  const {
    query,
    setQuery,
    searching,
    people,
    events,
    loading,
    refresh,
    toggleFollow,
    toggleAttendance,
    removeEvent,
  } = useExplore();
  const [creating, setCreating] = useState(false);
  const [openEventId, setOpenEventId] = useState<string | null>(null);

  // The tab stays mounted, so reload when coming back to it. The first load and
  // the searches are up to the hook.
  const latestRefresh = useRef(refresh);
  latestRefresh.current = refresh;
  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedBefore.current) latestRefresh.current();
      focusedBefore.current = true;
    }, []),
  );

  const openProfile = (userId: string) => {
    setOpenEventId(null);
    if (userId === profile?.id) {
      router.push("/(tabs)/profile");
    } else {
      router.push({ pathname: "/user/[id]", params: { id: userId } });
    }
  };

  const title = (text: string) => (
    <Text style={[styles.sectionTitle, { color: colors.text }]}>{text}</Text>
  );

  const peopleList = people.map((person) => (
    <PersonRow
      key={person.id}
      person={person}
      onPress={() => openProfile(person.id)}
      onToggleFollow={() => toggleFollow(person)}
    />
  ));

  const renderResults = () => {
    if (!people.length && !events.length) {
      return (
        <EmptyState
          icon={SearchX}
          title="No encontramos nada"
          subtitle="Probá con otro nombre, carrera o facultad"
        />
      );
    }
    return (
      <>
        {people.length > 0 && (
          <View style={styles.section}>
            {title("Gente")}
            {peopleList}
          </View>
        )}
        {events.length > 0 && (
          <View style={styles.section}>
            {title("Eventos")}
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onPress={() => setOpenEventId(event.id)}
                onToggleAttendance={() => toggleAttendance(event)}
              />
            ))}
          </View>
        )}
      </>
    );
  };

  const renderDiscover = () => (
    <>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          {title("Próximos eventos")}
          {events.length > 0 && (
            <TouchableOpacity
              onPress={() => setCreating(true)}
              accessibilityRole="button"
            >
              <Text style={[styles.link, { color: colors.tint }]}>
                Crear evento
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {events.length > 0 ? (
          <FlatList
            horizontal
            data={events}
            keyExtractor={(event) => event.id}
            renderItem={({ item }) => (
              <EventCard
                event={item}
                onPress={() => setOpenEventId(item.id)}
                onToggleAttendance={() => toggleAttendance(item)}
                style={styles.eventCard}
              />
            )}
            showsHorizontalScrollIndicator={false}
            style={styles.events}
            contentContainerStyle={styles.eventsContent}
          />
        ) : (
          <>
            <Text style={[styles.message, { color: colors.textMuted }]}>
              Todavía no hay ninguno. Armá el primero: una juntada para estudiar,
              una charla, un partido.
            </Text>
            <GhostButton
              title="Crear evento"
              icon={CalendarPlus}
              onPress={() => setCreating(true)}
            />
          </>
        )}
      </View>
      {people.length > 0 && (
        <View style={styles.section}>
          {title("Gente para seguir")}
          {peopleList}
        </View>
      )}
    </>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Explorar</Text>
        <SearchBar
          placeholder="Buscar gente, carreras, eventos..."
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery("")}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.section}>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </View>
        ) : searching ? (
          renderResults()
        ) : (
          renderDiscover()
        )}
      </ScrollView>

      <CreateEventModal
        visible={creating}
        onClose={() => setCreating(false)}
        onCreated={refresh}
      />
      <EventModal
        event={events.find((event) => event.id === openEventId) ?? null}
        onClose={() => setOpenEventId(null)}
        onToggleAttendance={toggleAttendance}
        onOrganizerPress={openProfile}
        onDeleted={removeEvent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  title: {
    fontFamily: Fonts.displayHeavy,
    fontSize: 25,
    letterSpacing: -0.9,
  },
  content: {
    flexGrow: 1,
    gap: 30,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 30,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontFamily: Fonts.display,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  link: {
    fontSize: 14,
    fontWeight: "600",
  },
  message: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  // The cards scroll up to the edges of the screen
  events: {
    marginHorizontal: -20,
  },
  eventsContent: {
    gap: 12,
    paddingHorizontal: 20,
  },
  eventCard: {
    width: 272,
  },
});

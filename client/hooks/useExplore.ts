import { useCallback, useEffect, useRef, useState } from "react";

import { useToast } from "@/components/ui/toast";
import { Event } from "@/core/Event";
import { UserSummary } from "@/core/User";
import { eventService } from "@/services/eventService";
import { userService } from "@/services/userService";

const TYPING_PAUSE = 350; // ms without typing before searching

/** People and events to discover, or the ones matching a search. */
export function useExplore() {
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<UserSummary[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const search = query.trim();

  // Identifies the latest request, to discard the answers to earlier ones.
  const version = useRef(0);

  const refresh = useCallback(async () => {
    const current = ++version.current;
    try {
      const [foundPeople, foundEvents] = await Promise.all([
        search ? userService.search(search) : userService.getSuggested(),
        eventService.fetchUpcoming(search || undefined),
      ]);
      if (current !== version.current) return;
      setPeople(foundPeople);
      setEvents(foundEvents);
    } catch {
      if (current !== version.current) return;
      showToast("No se pudo cargar. Probá de nuevo.", "error");
    }
    setLoading(false);
  }, [search, showToast]);

  useEffect(() => {
    version.current++;
    setLoading(true);
    const timer = setTimeout(refresh, search ? TYPING_PAUSE : 0);
    return () => clearTimeout(timer);
  }, [refresh, search]);

  const replacePerson = (person: UserSummary) =>
    setPeople((prev) => prev.map((p) => (p.id === person.id ? person : p)));

  const replaceEvent = (event: Event) =>
    setEvents((prev) => prev.map((e) => (e.id === event.id ? event : e)));

  // Both are optimistic updates, reverted on failure

  const toggleFollow = async (person: UserSummary) => {
    const followed = person.followedByMe;
    replacePerson({ ...person, followedByMe: !followed });
    try {
      if (followed) {
        await userService.unfollow(person.id);
      } else {
        await userService.follow(person.id);
      }
    } catch {
      replacePerson(person);
      showToast("No se pudo actualizar. Probá de nuevo.", "error");
    }
  };

  const toggleAttendance = async (event: Event) => {
    const { attending } = event;
    replaceEvent({
      ...event,
      attending: !attending,
      attendees: event.attendees + (attending ? -1 : 1),
    });
    try {
      if (attending) {
        await eventService.leave(event.id);
      } else {
        await eventService.attend(event.id);
      }
    } catch {
      replaceEvent(event);
      showToast("No se pudo actualizar. Probá de nuevo.", "error");
    }
  };

  const removeEvent = (eventId: string) =>
    setEvents((prev) => prev.filter((e) => e.id !== eventId));

  return {
    query,
    setQuery,
    searching: search !== "",
    people,
    events,
    loading,
    refresh,
    toggleFollow,
    toggleAttendance,
    removeEvent,
  };
}

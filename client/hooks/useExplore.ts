import { useCallback, useEffect, useRef, useState } from "react";

import { useToast } from "@/components/ui/toast";
import { useEventList } from "@/hooks/useEventList";
import { usePeopleList } from "@/hooks/usePeopleList";
import { eventService } from "@/services/eventService";
import { userService } from "@/services/userService";

const TYPING_PAUSE = 350; // ms without typing before searching

/** People and events to discover, or the ones matching a search. */
export function useExplore() {
  const [query, setQuery] = useState("");
  const { people, setPeople, toggleFollow } = usePeopleList();
  const { events, setEvents, toggleAttendance, removeEvent } = useEventList();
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
  }, [search, setEvents, setPeople, showToast]);

  useEffect(() => {
    version.current++;
    setLoading(true);
    const timer = setTimeout(refresh, search ? TYPING_PAUSE : 0);
    return () => clearTimeout(timer);
  }, [refresh, search]);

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

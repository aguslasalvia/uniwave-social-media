import { useState } from "react";

import { useToast } from "@/components/ui/toast";
import { Event } from "@/core/Event";
import { eventService } from "@/services/eventService";

/** List of events that can be joined and left from it. */
export function useEventList() {
  const [events, setEvents] = useState<Event[]>([]);
  const { showToast } = useToast();

  const replaceEvent = (event: Event) =>
    setEvents((prev) => prev.map((e) => (e.id === event.id ? event : e)));

  const toggleAttendance = async (event: Event) => {
    const { attending } = event;
    // Optimistic update, reverted on failure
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

  return { events, setEvents, toggleAttendance, removeEvent };
}

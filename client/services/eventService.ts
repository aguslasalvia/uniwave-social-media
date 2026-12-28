import { CreateEventForm, Event } from "@/core/Event";
import api from "@/utils/api";
import { getErrorMessage } from "@/utils/errors";

export const eventService = {
  fetchUpcoming: async (query?: string): Promise<Event[]> => {
    const response = await api.get("/events/upcoming", {
      params: { q: query },
    });
    return response.data ?? [];
  },

  // The ones the user organizes or is going to
  fetchMine: async (): Promise<Event[]> => {
    const response = await api.get("/events/mine");
    return response.data ?? [];
  },

  create: async (form: CreateEventForm) => {
    const data = new FormData();
    data.append("title", form.title.trim());
    data.append("description", form.description.trim());
    data.append("location", form.location.trim());
    // Typed in the phone's time zone, sent in UTC
    data.append(
      "startsAt",
      new Date(`${form.date}T${form.time}:00`).toISOString(),
    );
    if (form.image) {
      data.append("image", {
        uri: form.image,
        type: "image/jpeg",
        name: "event.jpg",
      } as any);
    }

    try {
      await api.post("/events/create", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    } catch (error) {
      throw new Error(
        getErrorMessage(
          error,
          {
            400: "Revisá los datos: el evento tiene que ser a futuro",
            413: "La imagen no puede superar los 10 MB",
            415: "Solo se aceptan imágenes JPEG, PNG o WebP",
          },
          "No se pudo crear el evento. Probá de nuevo.",
        ),
      );
    }
  },

  attend: async (eventId: string) => {
    await api.post("/events/attend", { event_id: eventId });
  },

  leave: async (eventId: string) => {
    await api.delete("/events/leave", { data: { event_id: eventId } });
  },

  delete: async (eventId: string) => {
    await api.delete("/events/delete", { data: { event_id: eventId } });
  },
};

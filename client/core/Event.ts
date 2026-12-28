import { PostAuthor } from "@/core/Post";

export interface Event {
  id: string;
  title: string;
  description: string;
  location: string;
  imageUrl: string; // empty without an image
  startsAt: number; // unix seconds
  organizer: PostAuthor;
  attendees: number;
  attending: boolean;
}

export interface CreateEventForm {
  title: string;
  description: string;
  location: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  image: string | null; // local uri
}

export const initialEventForm: CreateEventForm = {
  title: "",
  description: "",
  location: "",
  date: "",
  time: "",
  image: null,
};

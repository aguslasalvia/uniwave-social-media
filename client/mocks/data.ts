import { Event } from "@/core/Event";
import { Comment, Post, PostAuthor } from "@/core/Post";
import { PublicProfile, UserProfile } from "@/core/User";

// Sample data for development (see USE_MOCKS in utils/config.ts). It lives in
// memory: changes are lost when the app reloads.

export const photo = (seed: string, size: string) =>
  `https://picsum.photos/seed/${seed}/${size}`;

export const universities = [
  { id: "uni-fq", name: "Facultad de Química (fq.edu.uy)" },
  { id: "uni-fing", name: "Facultad de Ingeniería (fing.edu.uy)" },
  { id: "uni-fder", name: "Facultad de Derecho (fder.edu.uy)" },
  { id: "uni-ort", name: "Universidad ORT Uruguay" },
];

// Same palette the backend returns for Facultad de Química.
export const theme = {
  light: {
    background: "#ffffff",
    primary: "#f15b26",
    surface: "#ffffff",
    surfaceMuted: "#faf1ec",
    border: "#f0e2da",
    text: "#16181d",
    textMuted: "#5f6470",
  },
  dark: {
    background: "#16181d",
    primary: "#f47446",
    surface: "#1e2129",
    surfaceMuted: "#262a33",
    border: "#31353f",
    text: "#f4f5f7",
    textMuted: "#8a8a95",
  },
};

export const me: UserProfile = {
  id: "mock-me",
  fullName: "Ana Pérez",
  username: "ana",
  email: "ana@fq.edu.uy",
  phone: "099111111",
  dateOfBirth: "2001-03-12T00:00:00Z",
  university: universities[0].name,
  career: "Química",
  avatar: photo("uw-avatar-me", "96/96"),
};

// The number of posts and the friendship are worked out by the adapter.
type MockUser = Omit<PublicProfile, "posts" | "isFriend">;

const relations = {
  friends: { followedByMe: true, followsMe: true },
  followsMe: { followedByMe: false, followsMe: true },
  followedByMe: { followedByMe: true, followsMe: false },
  none: { followedByMe: false, followsMe: false },
};

export const users: MockUser[] = [
  {
    id: "mock-user-1",
    username: "valen.perez",
    fullName: "Valentina Pérez",
    university: universities[0].name,
    career: "Química",
    avatar: photo("uw-avatar-1", "96/96"),
    followers: 34,
    following: 21,
    ...relations.friends,
  },
  {
    id: "mock-user-2",
    username: "mati.rod",
    fullName: "Matías Rodríguez",
    university: universities[1].name,
    career: "Ingeniería en Computación",
    avatar: photo("uw-avatar-2", "96/96"),
    followers: 12,
    following: 48,
    ...relations.followsMe,
  },
  {
    id: "mock-user-3",
    username: "luciagarcia",
    fullName: "Lucía García",
    university: universities[2].name,
    career: "Abogacía",
    avatar: photo("uw-avatar-3", "96/96"),
    followers: 156,
    following: 73,
    ...relations.followedByMe,
  },
  {
    id: "mock-user-4",
    username: "santi.f",
    fullName: "Santiago Fernández",
    university: universities[3].name,
    career: "Ingeniería en Sistemas",
    avatar: "", // to see the initial in place of the photo
    followers: 8,
    following: 15,
    ...relations.none,
  },
];

const newUsers: [string, string, number, string][] = [
  ["Camila Núñez", "cami.nunez", 0, "Bioquímica"],
  ["Joaquín Silva", "joacosilva", 1, "Ingeniería Eléctrica"],
  ["Martina López", "martilopez", 3, "Diseño Gráfico"],
];
newUsers.forEach(([fullName, username, university, career], i) =>
  users.push({
    id: `mock-user-${users.length + 1}`,
    username,
    fullName,
    university: universities[university].name,
    career,
    avatar: photo(`uw-avatar-new-${i}`, "96/96"),
    followers: 5 + i * 9,
    following: 12 + i * 4,
    ...relations.none,
  }),
);

export const toAuthor = (user: MockUser | UserProfile): PostAuthor => ({
  id: user.id,
  username: user.username,
  fullName: user.fullName,
  university: user.university,
  avatar: user.avatar ?? "",
});

const contents = [
  "¡Terminamos el proyecto de laboratorio! Tres semanas de trabajo pero valió la pena. Gracias al equipo 🧪",
  "¿Alguien tiene los apuntes de Cálculo 2 del semestre pasado? Los míos quedaron en la casa de mis viejos 😅",
  "Atardecer desde la terraza de la facultad. A veces hay que parar y mirar un poco 🌅",
  "Se viene la hackathon del sábado, ¿quién se prende? Todavía quedan lugares en nuestro equipo.",
  "Entrega final lista ✔️ Ahora sí, a dormir 72 horas seguidas.",
  "¿Recomiendan alguna electiva para el semestre que viene?",
  "Dato: la biblioteca a la tarde es el mejor lugar para estudiar.",
];
const replies = ["¡Qué bueno! 👏", "Me sumo", "¿Me pasás más info?"];

const now = Math.floor(Date.now() / 1000);

export const comments: Record<string, Comment[]> = {};

// Enough posts for more than two pages, newest first.
export const posts: Post[] = Array.from({ length: 48 }, (_, i) => {
  const id = `mock-post-${i}`;
  const createdAt = now - (i + 1) * 5400;

  comments[id] = replies.slice(0, i % 4).map((content, j) => ({
    id: `${id}-comment-${j}`,
    user: toAuthor(users[j]),
    content,
    createdAt: createdAt + (j + 1) * 600,
  }));

  return {
    id,
    user: toAuthor(i % 5 === 4 ? me : users[i % 5]),
    content: contents[i % contents.length],
    imageUrl: i % 3 === 0 ? [photo(`uw-post-${i}`, "800/500")] : [],
    createdAt,
    privacy: i % 6 === 1 ? "friends" : "public",
    likesCount: (i * 7) % 60,
    likedByMe: false,
    comments: comments[id].length,
    cursor: id,
  };
});

// Some days from now, at the given hour
const at = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return Math.floor(date.setHours(hour, 0, 0, 0) / 1000);
};

// Soonest first
export const events: Event[] = [
  {
    id: "mock-event-0",
    title: "Repaso para el parcial de Orgánica",
    description:
      "Nos juntamos a hacer ejercicios de parciales viejos. Traé los tuyos y algo para el mate.",
    location: "Biblioteca de Facultad de Química",
    imageUrl: "",
    startsAt: at(1, 18),
    organizer: toAuthor(users[0]),
    attendees: 7,
    attending: true,
  },
  {
    id: "mock-event-1",
    title: "Hackathon universitaria",
    description:
      "48 horas para armar algo desde cero. Equipos de hasta cuatro, no hace falta saber programar.",
    location: "Aula Magna, Facultad de Ingeniería",
    imageUrl: photo("uw-event-1", "800/400"),
    startsAt: at(5, 9),
    organizer: toAuthor(users[1]),
    attendees: 156,
    attending: false,
  },
  {
    id: "mock-event-2",
    title: "Fútbol 5 entre facultades",
    description: "",
    location: "Canchas del Parque Rodó",
    imageUrl: "",
    startsAt: at(8, 20),
    organizer: toAuthor(me),
    attendees: 1,
    attending: true,
  },
];

import {
  BookOpen,
  Code,
  GraduationCap,
  Mic,
  PartyPopper,
  Trophy,
} from "lucide-react-native";

import { ExploreData } from "@/core/Explore";

const categories = [
  { id: 1, name: "Eventos", icon: PartyPopper, color: "#f43f5e", count: 12 },
  {
    id: 2,
    name: "Grupos de Estudio",
    icon: BookOpen,
    color: "#0ea5e9",
    count: 8,
  },
  { id: 3, name: "Clubes", icon: Trophy, color: "#f59e0b", count: 15 },
  { id: 4, name: "Tutorías", icon: GraduationCap, color: "#10b981", count: 6 },
  { id: 5, name: "Hackathons", icon: Code, color: "#8b5cf6", count: 3 },
  { id: 6, name: "Conferencias", icon: Mic, color: "#ec4899", count: 9 },
];

const trendingEvents = [
  {
    id: 1,
    title: "Hackathon Universitario 2024",
    description: "48 horas de programación y innovación",
    date: "15-17 Mar",
    time: "9:00 AM",
    location: "Auditorio Principal",
    attendees: 156,
    image: "https://picsum.photos/seed/uw-event-1/480/240",
    category: "Hackathons",
  },
  {
    id: 2,
    title: "Conferencia de IA y Machine Learning",
    description: "Descubre las últimas tendencias en IA",
    date: "22 Mar",
    time: "2:00 PM",
    location: "Sala de Conferencias",
    attendees: 89,
    image: "https://picsum.photos/seed/uw-event-2/480/240",
    category: "Conferencias",
  },
  {
    id: 3,
    title: "Grupo de Estudio: Matemáticas Avanzadas",
    description: "Sesión de repaso para exámenes finales",
    date: "20 Mar",
    time: "6:00 PM",
    location: "Biblioteca Central",
    attendees: 23,
    image: "https://picsum.photos/seed/uw-event-3/480/240",
    category: "Grupos de Estudio",
  },
  {
    id: 4,
    title: "Club de Emprendimiento",
    description: "Networking y presentación de startups",
    date: "25 Mar",
    time: "7:00 PM",
    location: "Centro de Innovación",
    attendees: 67,
    image: "https://picsum.photos/seed/uw-event-4/480/240",
    category: "Clubes",
  },
];

const studyGroups = [
  {
    id: 1,
    name: "Programación React",
    members: 12,
    subject: "Desarrollo Web",
    nextSession: "Mañana 3:00 PM",
    avatar: "https://picsum.photos/seed/uw-group-1/96/96",
  },
  {
    id: 2,
    name: "Cálculo Diferencial",
    members: 8,
    subject: "Matemáticas",
    nextSession: "Hoy 5:00 PM",
    avatar: "https://picsum.photos/seed/uw-group-2/96/96",
  },
  {
    id: 3,
    name: "Física Cuántica",
    members: 15,
    subject: "Física",
    nextSession: "Viernes 2:00 PM",
    avatar: "https://picsum.photos/seed/uw-group-3/96/96",
  },
  {
    id: 4,
    name: "Historia del Arte",
    members: 6,
    subject: "Arte",
    nextSession: "Lunes 4:00 PM",
    avatar: "https://picsum.photos/seed/uw-group-4/96/96",
  },
];

export const mockExploreData: ExploreData = {
  categories,
  trendingEvents,
  studyGroups,
};

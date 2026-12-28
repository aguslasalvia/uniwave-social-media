import { LucideIcon } from "lucide-react-native";

export interface ExploreData {
  categories: {
    id: number;
    name: string;
    icon: LucideIcon;
    color: string;
    count: number;
  }[];
  trendingEvents: {
    id: number;
    title: string;
    description: string;
    date: string;
    time: string;
    location: string;
    attendees: number;
    image: string;
    category: string;
  }[];
  studyGroups: {
    id: number;
    name: string;
    members: number;
    subject: string;
    nextSession: string;
    avatar: string;
  }[];
}

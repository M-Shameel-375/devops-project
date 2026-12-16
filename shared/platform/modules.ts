import { BookOpen, Handshake, Layers3, Sparkles, type LucideIcon } from "lucide-react";

export type ModuleId = "swap" | "mentor" | "projects" | "ai";

export interface PlatformModule {
  id: ModuleId;
  label: string;
  summary: string;
  title: string;
  description: string;
  points: string[];
  action: string;
  icon: LucideIcon;
}

/** The four parts of Skill-Verse, shared by the landing and auth pages. */
export const modules: PlatformModule[] = [
  {
    id: "swap",
    label: "Skill Swap",
    summary: "Trade skills with peers, free",
    title: "Teach what you know. Learn what you need.",
    description:
      "Get matched with someone whose skills mirror yours, then learn from each other over chat and live video. Money never stands between you and a new skill.",
    points: ["Two-way skill matching", "Private chat with AI help", "Video calls with a shared whiteboard"],
    action: "Start swapping",
    icon: Handshake,
  },
  {
    id: "mentor",
    label: "Mentoring",
    summary: "Learn from working professionals",
    title: "Learn current skills from people doing the job.",
    description:
      "Follow structured courses and live classes from verified instructors when you want a clear path instead of outdated theory.",
    points: ["Verified instructor badges", "Free preview lessons", "Live classes and recordings"],
    action: "Find a mentor",
    icon: BookOpen,
  },
  {
    id: "projects",
    label: "Projects",
    summary: "Build real work in a team",
    title: "Get the hands-on experience a degree leaves out.",
    description:
      "Join instructor-led projects on real repositories, work the way an industry team works, and finish with something worth showing.",
    points: ["Real GitHub repositories", "Shared progress checklist", "Group calls with your team"],
    action: "Join a project",
    icon: Layers3,
  },
  {
    id: "ai",
    label: "AI Tutor",
    summary: "On-demand help that knows you",
    title: "A tutor that knows where you are.",
    description:
      "Ask anything about your skill, generate a quiz on demand and follow a roadmap shaped to your goal, at any hour of the day.",
    points: ["Quizzes with instant feedback", "Personal learning roadmaps", "Guidance based on your profile"],
    action: "Meet the tutor",
    icon: Sparkles,
  },
];

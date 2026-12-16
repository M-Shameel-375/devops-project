import {
  ArrowLeftRight,
  Award,
  BadgeCheck,
  BookOpenCheck,
  Bot,
  Brain,
  CalendarClock,
  ClipboardCheck,
  FileText,
  GitBranch,
  ListChecks,
  MessagesSquare,
  NotebookPen,
  PlayCircle,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";

import type { ModuleId } from "@/shared/platform/modules";

export interface FeatureContent {
  /** Live now, or still being built. Pages never promise a date. */
  status: "live" | "soon";
  eyebrow: string;
  title: string;
  intro: string;
  steps: { title: string; text: string }[];
  features: { icon: LucideIcon; title: string; text: string }[];
  goodFor: string[];
  faqs: { question: string; answer: string }[];
}

export const FEATURES: Record<ModuleId, FeatureContent> = {
  swap: {
    status: "live",
    eyebrow: "Skill Swap · free",
    title: "Teach what you know. Learn what you need.",
    intro:
      "Post a skill you can teach and one you want to learn. Skill-Verse finds people whose skills mirror yours, so you trade lessons instead of paying for them.",
    steps: [
      { title: "Post your skills", text: "Say what you can teach, what you want back, when you're free and how you like to meet." },
      { title: "Get matched", text: "Two-way matches come first, with a score that shows exactly why: skills, level, times and language." },
      { title: "Agree a swap", text: "Send a request with a short note. Once it's accepted, a private chat opens for both of you." },
      { title: "Learn together", text: "Plan goals, schedule sessions, and meet on video with a shared whiteboard. Review each other after." },
    ],
    features: [
      { icon: ArrowLeftRight, title: "Two-way matching", text: "You teach them, they teach you. One-way matches still show, ranked below." },
      { icon: Search, title: "Explore every post", text: "Filter by category, level and free times, then open any post for the full details." },
      { icon: MessagesSquare, title: "Private chat", text: "Replies, reactions, photos and code blocks, kept inside the swap." },
      { icon: Sparkles, title: "AI in the chat", text: "Type @ai to ask a question, privately or for both of you, and get notes from the whole chat." },
      { icon: Video, title: "Video sessions", text: "Join from the chat or your calendar, with screen sharing and a whiteboard." },
      { icon: ShieldCheck, title: "Trust Score", text: "Sessions finished and reviews earned build a score that shows you follow through." },
    ],
    goodFor: ["Fresh graduates who know one stack and need another", "Learners who'd rather practise with a peer than watch tutorials", "Anyone who wants to learn without paying for it"],
    faqs: [
      { question: "Does it cost anything?", answer: "No. Skill swaps are free, and they always will be. You pay each other in lessons, not money." },
      { question: "What if I'm not an expert?", answer: "You don't need to be. Teach what you know well enough to explain, and say your level honestly on the post." },
      { question: "What if a swap doesn't work out?", answer: "Either of you can cancel with a reason. You can also block or report someone, and an admin will look at reports." },
    ],
  },
  mentor: {
    status: "soon",
    eyebrow: "Mentoring · paid",
    title: "Learn current skills from people doing the job.",
    intro:
      "When a peer can't take you further, a verified instructor can. Structured courses and live classes, taught by working professionals, with free previews before you pay.",
    steps: [
      { title: "Find an instructor", text: "Browse verified instructors by skill, experience and reviews from past learners." },
      { title: "Try before you pay", text: "Watch free preview lessons to see if their teaching suits you." },
      { title: "Enrol and learn", text: "Follow the course at your pace, and join live classes when they run." },
      { title: "Show what you learned", text: "Finished courses appear on your profile and add to your Trust Score." },
    ],
    features: [
      { icon: BadgeCheck, title: "Verified instructors", text: "Every instructor is checked by the admin team before they can teach." },
      { icon: PlayCircle, title: "Free previews", text: "Preview lessons on every course, so you never pay blind." },
      { icon: Video, title: "Live classes", text: "Scheduled classes with questions answered live, and recordings after." },
      { icon: BookOpenCheck, title: "Structured courses", text: "Lessons in order, with clear goals instead of scattered theory." },
      { icon: Star, title: "Honest reviews", text: "Only learners who enrolled can review, so ratings mean something." },
      { icon: ShieldCheck, title: "Checked payments", text: "Payments are verified by an admin, and instructor payouts are approved, never automatic." },
    ],
    goodFor: ["Learners ready for depth after a few swaps", "Career changers who want a guided path", "Professionals keeping up with new tools"],
    faqs: [
      { question: "Is it ready yet?", answer: "Not yet. Mentoring is being built now. Skill Swap is live today, and your profile carries over when mentoring opens." },
      { question: "Who can teach?", answer: "Working professionals who apply and pass the admin team's checks." },
      { question: "How are payments handled?", answer: "You pay for the course you choose. The admin team verifies payments and approves instructor withdrawals." },
    ],
  },
  projects: {
    status: "soon",
    eyebrow: "Projects · team work",
    title: "Get the hands-on experience a degree leaves out.",
    intro:
      "Join an instructor-led project with a small team, work on a real repository with deadlines and reviews, and finish with something you can show an employer.",
    steps: [
      { title: "Pick a project", text: "Choose by stack, size and time needed. Each one lists the skills it expects." },
      { title: "Join a team", text: "Work with three to five learners and an instructor who reviews your work." },
      { title: "Build it for real", text: "Branches, pull requests, code reviews and a shared checklist, the way teams work." },
      { title: "Ship and show it", text: "The finished project and your part in it go on your profile." },
    ],
    features: [
      { icon: GitBranch, title: "Real repositories", text: "Work on GitHub with branches, pull requests and reviews." },
      { icon: ListChecks, title: "Shared checklist", text: "Everyone sees what's done, what's next and who's on it." },
      { icon: Users, title: "Team calls", text: "Group video calls for stand-ups, planning and demos." },
      { icon: ClipboardCheck, title: "Instructor reviews", text: "Feedback on your code from someone who does this for a living." },
      { icon: CalendarClock, title: "Real deadlines", text: "Milestones that keep the team moving, like a job would." },
      { icon: Award, title: "Proof of work", text: "A project page that shows what you built and what you did." },
    ],
    goodFor: ["Graduates with no team experience on their CV", "Learners who've done tutorials and want something real", "Anyone preparing for a first developer job"],
    faqs: [
      { question: "Is it ready yet?", answer: "Not yet. Projects are being built now. Skill Swap is live today." },
      { question: "How big are the teams?", answer: "Small, usually three to five learners with one instructor." },
      { question: "Do I need to be advanced?", answer: "No. Each project says what it expects, and some are made for beginners." },
    ],
  },
  ai: {
    status: "soon",
    eyebrow: "AI Tutor · any hour",
    title: "A tutor that knows where you are.",
    intro:
      "Ask anything about the skill you're learning, take a quiz made for you, and follow a roadmap shaped to your goal. Part of it already works inside swap chats today.",
    steps: [
      { title: "Tell it your goal", text: "A job, a skill or an interview. It reads your profile to start from where you are." },
      { title: "Ask and practise", text: "Questions answered in plain words, and quizzes with instant feedback." },
      { title: "Follow a roadmap", text: "Weekly steps toward your goal that change as you improve." },
      { title: "Find your gaps", text: "It notices what you get wrong and brings it back until it sticks." },
    ],
    features: [
      { icon: Sparkles, title: "@ai in chat (live)", text: "Ask the AI inside any swap chat today, privately or for both of you." },
      { icon: NotebookPen, title: "Chat notes (live)", text: "Turn a whole swap chat into tidy study notes in one tap." },
      { icon: Brain, title: "Quizzes", text: "Quizzes on your skill and level, with instant feedback on every answer." },
      { icon: Route, title: "Roadmaps", text: "A step-by-step plan for your goal, built from your profile." },
      { icon: FileText, title: "Interview prep", text: "Practice questions for the role you want, with model answers." },
      { icon: Bot, title: "Always on", text: "No booking and no waiting, at any hour." },
    ],
    goodFor: ["Learners stuck between sessions", "Anyone preparing for an interview", "People who want a plan, not a pile of links"],
    faqs: [
      { question: "What works today?", answer: "Inside swap chats you can type @ai to ask a question and make AI notes from the chat. The full tutor with quizzes and roadmaps is being built now." },
      { question: "Is my chat private?", answer: "You choose who sees each answer: only you, or both of you. Private answers are never shown to your partner." },
      { question: "Is there a limit?", answer: "Yes, a fair daily limit per chat, so it stays fast for everyone." },
    ],
  },
};

export const STATUS_TEXT = { live: "Live now", soon: "Coming soon" } as const;


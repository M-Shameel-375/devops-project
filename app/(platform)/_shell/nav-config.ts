import {
  ArrowLeftRight,
  Bot,
  BookOpenCheck,
  Compass,
  CalendarClock,
  LayoutDashboard,
  LifeBuoy,
  MessagesSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the menu, but not open yet. */
  soon?: boolean;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

/** The app navigation. To add a page, add one line to the section it belongs in. */
export const NAV_SECTIONS: NavSection[] = [
  {
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Skill Swap",
    items: [
      { href: "/skills", label: "My skills", icon: BookOpenCheck },
      { href: "/matches", label: "Find matches", icon: Search },
      { href: "/explore", label: "Explore", icon: Compass },
      { href: "/swaps", label: "Swap requests", icon: ArrowLeftRight },
      { href: "/messages", label: "Messages", icon: MessagesSquare },
      { href: "/sessions", label: "Sessions", icon: CalendarClock },
    ],
  },
  {
    title: "Learning",
    items: [{ href: "/ai-tutor", label: "AI Tutor", icon: Bot, soon: true }],
  },
  {
    title: "Account",
    items: [
      { href: "/account/profile", label: "Profile", icon: UserRound },
      { href: "/account/security", label: "Sign-in and security", icon: ShieldCheck },
      { href: "/account/preferences", label: "Preferences", icon: SlidersHorizontal },
      { href: "/account/support", label: "Help and support", icon: LifeBuoy },
    ],
  },
];

const ALL_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

export function activeNavItem(pathname: string) {
  return (
    ALL_ITEMS.filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)).sort(
      (a, b) => b.href.length - a.href.length,
    )[0] ?? null
  );
}

import {
  Activity,
  ArrowLeftRight,
  BookOpenCheck,
  CalendarClock,
  Flag,
  Inbox,
  Library,
  MessagesSquare,
  LayoutDashboard,
  ScrollText,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

/** The admin navigation. To add a page, add one line to the section it belongs in. */
export const NAV_SECTIONS: NavSection[] = [
  {
    items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }],
  },
  {
    title: "User management",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/users/activity", label: "Activity logs", icon: Activity },
      { href: "/admin/users/requests", label: "Requests", icon: Inbox },
    ],
  },
  {
    title: "Peer-to-peer",
    items: [
      { href: "/admin/peer/listings", label: "Skill listings", icon: BookOpenCheck },
      { href: "/admin/peer/swaps", label: "Swap requests", icon: ArrowLeftRight },
      { href: "/admin/peer/sessions", label: "Swap sessions", icon: CalendarClock },
      { href: "/admin/peer/catalog", label: "Skill catalog", icon: Library },
      { href: "/admin/ai", label: "AI assistant", icon: Sparkles },
    ],
  },
  {
    title: "Trust and safety",
    items: [
      { href: "/admin/safety/reports", label: "Reports", icon: Flag },
      { href: "/admin/safety/chats", label: "Conversations", icon: MessagesSquare },
    ],
  },
  {
    title: "Administration",
    items: [
      { href: "/admin/administrators", label: "Admins and access", icon: ShieldCheck },
      { href: "/admin/logs", label: "Audit log", icon: ScrollText },
      { href: "/admin/account", label: "My account", icon: UserCog },
    ],
  },
];

const ALL_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

/** Finds the nav item for a page. The most specific matching path wins. */
export function activeNavItem(pathname: string) {
  return (
    ALL_ITEMS.filter((item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`))).sort(
      (a, b) => b.href.length - a.href.length,
    )[0] ?? null
  );
}

export function pageTitle(pathname: string) {
  return activeNavItem(pathname)?.label ?? (pathname.startsWith("/admin/notifications") ? "Notifications" : "Admin");
}

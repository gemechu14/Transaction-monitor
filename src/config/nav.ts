import {
  Blocks,
  Boxes,
  ClipboardList,
  GitCompareArrows,
  LayoutDashboard,
  Network,
  Receipt,
  Scale,
  ShieldAlert,
  FileBarChart,
  ScrollText,
  Settings,
  Siren,
  Trophy,
  SquareKanban,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/types/auth";

/** Sidebar groups, in the order they are shown. */
export const NAV_SECTIONS = [
  "Monitoring",
  "Transactions",
  "Reconciliation",
  "Value",
  "Integration",
  "Team",
  "Operations",
  "Administration",
] as const;
export type NavSection = (typeof NAV_SECTIONS)[number];

export interface NavItem {
  title: string;
  section: NavSection;
  href: string;
  icon: LucideIcon;
  description: string;
  /** Who can see and open this page. */
  roles: readonly UserRole[];
}

/** The monitoring dashboard: admins and regular users. */
const MONITORING: readonly UserRole[] = ["ADMIN", "USER"];
/** Pages the reconciliation team shares with the monitoring dashboard. */
const SHARED: readonly UserRole[] = ["ADMIN", "USER", "RECONCILIATION"];
/** The integration pages: the monitoring roles plus directors. */
const INTEGRATION: readonly UserRole[] = ["ADMIN", "USER", "DIRECTOR"];
/** The team pages: the team itself plus directors, who follow its work. */
const TEAM: readonly UserRole[] = ["ADMIN", "USER", "DIRECTOR"];

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Overview",
    href: "/overview",
    section: "Monitoring",
    icon: LayoutDashboard,
    description: "Health of every channel routed through the WSO2 API gateway",
    roles: MONITORING,
  },
  {
    title: "Channels",
    href: "/channels",
    section: "Monitoring",
    icon: Network,
    description: "Per-channel throughput, reliability and gateway response times",
    roles: MONITORING,
  },
  {
    title: "Comparison",
    href: "/comparison",
    section: "Monitoring",
    icon: GitCompareArrows,
    description: "Compare two channels, or one channel across two periods",
    roles: MONITORING,
  },
  {
    title: "Transactions",
    href: "/transactions",
    section: "Transactions",
    icon: Receipt,
    description: "Searchable, paginated log of individual transactions.",
    roles: SHARED,
  },
  {
    title: "Reconciliation",
    href: "/reconciliation",
    section: "Reconciliation",
    icon: Scale,
    description: "Inflow against outflow per channel, with exception and reversal exposure",
    roles: SHARED,
  },
  {
    title: "Anomalies",
    href: "/anomalies",
    section: "Monitoring",
    icon: ShieldAlert,
    description: "Detected outliers and suspicious activity across channels.",
    roles: MONITORING,
  },
  {
    title: "Incidents",
    href: "/incidents",
    section: "Operations",
    icon: Siren,
    description: "What is broken, who owns it and how long it has been going on",
    roles: TEAM,
  },
  {
    title: "Reports",
    href: "/reports",
    section: "Operations",
    icon: FileBarChart,
    description: "Scheduled and on-demand exports for stakeholders.",
    roles: SHARED,
  },
  {
    title: "Team impact",
    href: "/team-impact",
    section: "Value",
    icon: Trophy,
    description: "What the integration team delivered and kept running",
    roles: TEAM,
  },
  {
    title: "Requests",
    href: "/requests",
    section: "Integration",
    icon: ClipboardList,
    description: "Everything other teams ask for, in one queue ranked by priority",
    roles: INTEGRATION,
  },
  {
    title: "API catalog",
    href: "/api-catalog",
    section: "Integration",
    icon: Blocks,
    description: "Every API the team owns, from request to retirement",
    roles: INTEGRATION,
  },
  {
    title: "Consumer apps",
    href: "/consumer-apps",
    section: "Integration",
    icon: Boxes,
    description: "Every internal and external app that calls the team's APIs",
    roles: INTEGRATION,
  },
  {
    title: "Task board",
    href: "/task-board",
    section: "Team",
    icon: SquareKanban,
    description: "Who is doing what, what is blocked and what is due",
    roles: TEAM,
  },
  {
    title: "Directives",
    href: "/directives",
    section: "Team",
    icon: ScrollText,
    description: "Orders from directors to the integration manager",
    roles: TEAM,
  },
  {
    title: "Members",
    href: "/members",
    section: "Team",
    icon: UsersRound,
    description: "People, experience, workload and who is on call",
    roles: TEAM,
  },
  {
    title: "Settings",
    href: "/settings",
    section: "Administration",
    icon: Settings,
    description: "Manage who can access the workspace and what they can do",
    roles: ["ADMIN"],
  },
];

/** Where a role lands after login, and where it is sent from pages it can't open. */
export function homePathFor(role: UserRole | undefined): string {
  if (role === "RECONCILIATION") return "/reconciliation";
  if (role === "DIRECTOR") return "/requests";
  return "/overview";
}

/** The nav item for a path, if the path belongs to one. */
export function navItemFor(pathname: string | null): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname?.startsWith(item.href));
}

/** Pages outside the nav (e.g. Profile) are open to every signed-in user. */
export function canOpenPath(role: UserRole | undefined, pathname: string | null): boolean {
  const item = navItemFor(pathname);
  return !item || (role !== undefined && item.roles.includes(role));
}

/** The pages a role can open. */
export function navItemsFor(role: UserRole | undefined): NavItem[] {
  return role ? NAV_ITEMS.filter((item) => item.roles.includes(role)) : [];
}

/** The sidebar for a role: its pages grouped by section, empty sections left out. */
export function navSectionsFor(role: UserRole | undefined): { section: NavSection; items: NavItem[] }[] {
  const items = navItemsFor(role);
  return NAV_SECTIONS.map((section) => ({ section, items: items.filter((i) => i.section === section) })).filter(
    (g) => g.items.length > 0,
  );
}

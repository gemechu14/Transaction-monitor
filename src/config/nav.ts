import {
  Blocks,
  ClipboardCheck,
  ClipboardList,
  GitCompareArrows,
  LayoutDashboard,
  Network,
  // Receipt,
  // Scale,
  // ShieldAlert,
  // FileBarChart,
  Settings,
  SquareKanban,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/types/auth";
import type { HubModule } from "@/types/settings";

/** Sidebar groups, in the order they are shown. */
export const NAV_SECTIONS = [
  "Monitoring",
  "Transactions",
  "Integration",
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
  /** The hub module it belongs to; Settings can switch a module's pages off in the sidebar. */
  module?: HubModule;
}

/** The monitoring dashboard: the team, plus directors and presidents, who only view it. */
const MONITORING: readonly UserRole[] = ["ADMIN", "USER", "DIRECTOR", "PRESIDENT"];
/** Pages the reconciliation team shares with the monitoring dashboard. Unused while those pages are parked. */
// const SHARED: readonly UserRole[] = ["ADMIN", "USER", "RECONCILIATION"];
/** The integration pages: the team plus directors. */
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
  // Waiting on WSO2 (see docs/wso2-apis-needed.html). Uncomment when its APIs are ready,
  // and remove these paths from PARKED_PATHS below.
  // {
  //   title: "Anomalies",
  //   href: "/anomalies",
  //   section: "Monitoring",
  //   icon: ShieldAlert,
  //   description: "Detected outliers and suspicious activity across channels.",
  //   roles: MONITORING,
  // },
  // {
  //   title: "Transactions",
  //   href: "/transactions",
  //   section: "Transactions",
  //   icon: Receipt,
  //   description: "Searchable, paginated log of individual transactions.",
  //   roles: SHARED,
  // },
  // {
  //   title: "Reconciliation",
  //   href: "/reconciliation",
  //   section: "Transactions",
  //   icon: Scale,
  //   description: "Inflow against outflow per channel, with exception and reversal exposure",
  //   roles: SHARED,
  // },
  // {
  //   title: "Reports",
  //   href: "/reports",
  //   section: "Transactions",
  //   icon: FileBarChart,
  //   description: "Scheduled and on-demand exports for stakeholders.",
  //   roles: SHARED,
  // },
  {
    title: "Requests",
    href: "/requests",
    section: "Integration",
    icon: ClipboardList,
    description: "Everything other teams ask for, in one queue ranked by priority",
    roles: INTEGRATION,
    module: "integration",
  },
  {
    title: "Project board",
    href: "/project-board",
    section: "Integration",
    icon: SquareKanban,
    description: "Assigned requests by where they are",
    roles: TEAM,
    module: "team",
  },
  {
    title: "API catalog",
    href: "/api-catalog",
    section: "Integration",
    icon: Blocks,
    description: "Every API the team owns, from request to retirement",
    roles: INTEGRATION,
    module: "integration",
  },
  {
    title: "Approvals",
    href: "/approvals",
    section: "Integration",
    icon: ClipboardCheck,
    description: "Members' API edits and deletes waiting for the manager",
    roles: ["ADMIN", "USER"],
    module: "integration",
  },
  {
    title: "Members",
    href: "/members",
    section: "Integration",
    icon: UsersRound,
    description: "The integration team: experience and workload",
    roles: TEAM,
    module: "team",
  },
  {
    title: "Settings",
    href: "/settings",
    section: "Administration",
    icon: Settings,
    description: "Branding, service levels, users and channels",
    // Directors view it all and manage director, president and reconciliation users.
    roles: ["ADMIN", "DIRECTOR"],
  },
];

/** Pages reached from elsewhere than the sidebar, so the top bar still names them. */
export const OTHER_PAGES: { href: string; title: string; description: string }[] = [
  { href: "/profile", title: "Profile", description: "Who you are signed in as, and what you did last" },
];

/**
 * Pages taken out of the sidebar until WSO2 has their APIs. They stay closed to every
 * role, since pages outside the nav are otherwise open to anyone signed in.
 */
const PARKED_PATHS = ["/anomalies", "/transactions", "/reconciliation", "/reports"];
const isParked = (pathname: string | null) => PARKED_PATHS.some((p) => pathname?.startsWith(p));

/** Where a role lands after login, and where it is sent from pages it can't open. */
export function homePathFor(role: UserRole | undefined): string {
  // The reconciliation team's pages are parked, so they land on their profile for now.
  if (role === "RECONCILIATION") return isParked("/reconciliation") ? "/profile" : "/reconciliation";
  if (role === "DIRECTOR") return "/requests";
  return "/overview";
}

/** The nav item for a path, if the path belongs to one. */
export function navItemFor(pathname: string | null): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname?.startsWith(item.href));
}

/** Pages outside the nav (e.g. Profile) are open to every signed-in user. */
export function canOpenPath(role: UserRole | undefined, pathname: string | null): boolean {
  if (isParked(pathname)) return false;
  const item = navItemFor(pathname);
  return !item || (role !== undefined && item.roles.includes(role));
}

/** The pages a role can open. */
export function navItemsFor(role: UserRole | undefined): NavItem[] {
  return role ? NAV_ITEMS.filter((item) => item.roles.includes(role)) : [];
}

/** The sidebar for a role: its pages grouped by section, empty sections left out. Modules switched off are hidden. */
export function navSectionsFor(
  role: UserRole | undefined,
  modules?: Partial<Record<HubModule, boolean>>,
): { section: NavSection; items: NavItem[] }[] {
  const items = navItemsFor(role).filter((i) => !i.module || modules?.[i.module] !== false);
  return NAV_SECTIONS.map((section) => ({ section, items: items.filter((i) => i.section === section) })).filter(
    (g) => g.items.length > 0,
  );
}

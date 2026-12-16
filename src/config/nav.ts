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
  Settings,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/types/auth";

export interface NavItem {
  title: string;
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

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Overview",
    href: "/overview",
    icon: LayoutDashboard,
    description: "Health of every channel routed through the WSO2 API gateway",
    roles: MONITORING,
  },
  {
    title: "Channels",
    href: "/channels",
    icon: Network,
    description: "Per-channel throughput, reliability and gateway response times",
    roles: MONITORING,
  },
  {
    title: "Comparison",
    href: "/comparison",
    icon: GitCompareArrows,
    description: "Compare two channels, or one channel across two periods",
    roles: MONITORING,
  },
  {
    title: "Transactions",
    href: "/transactions",
    icon: Receipt,
    description: "Searchable, paginated log of individual transactions.",
    roles: SHARED,
  },
  {
    title: "Reconciliation",
    href: "/reconciliation",
    icon: Scale,
    description: "Inflow against outflow per channel, with exception and reversal exposure",
    roles: SHARED,
  },
  {
    title: "Anomalies",
    href: "/anomalies",
    icon: ShieldAlert,
    description: "Detected outliers and suspicious activity across channels.",
    roles: MONITORING,
  },
  {
    title: "Reports",
    href: "/reports",
    icon: FileBarChart,
    description: "Scheduled and on-demand exports for stakeholders.",
    roles: SHARED,
  },
  {
    title: "Requests",
    href: "/requests",
    icon: ClipboardList,
    description: "Everything other teams ask for, in one queue ranked by priority",
    roles: INTEGRATION,
  },
  {
    title: "API catalog",
    href: "/api-catalog",
    icon: Blocks,
    description: "Every API the team owns, from request to retirement",
    roles: INTEGRATION,
  },
  {
    title: "Consumer apps",
    href: "/consumer-apps",
    icon: Boxes,
    description: "Every internal and external app that calls the team's APIs",
    roles: INTEGRATION,
  },
  {
    title: "Settings",
    href: "/settings",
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

/** The sidebar for a role: the pages it can open, with its home page first. */
export function navItemsFor(role: UserRole | undefined): NavItem[] {
  if (!role) return [];
  const home = homePathFor(role);
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));
  return [...items.filter((i) => i.href === home), ...items.filter((i) => i.href !== home)];
}

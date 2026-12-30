"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu } from "lucide-react";

import { NavLinks } from "@/components/layout/nav-links";
import { NotificationBell } from "@/components/layout/notification-bell";
import { SidebarProfile } from "@/components/layout/sidebar-profile";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NAV_ITEMS, OTHER_PAGES } from "@/config/nav";
import { SITE_CONFIG } from "@/config/site";
import { useProductName } from "@/hooks";

function useCurrentPage(): { title: string; description: string; section?: string } {
  const pathname = usePathname();
  return (
    NAV_ITEMS.find((item) => pathname?.startsWith(item.href)) ??
    OTHER_PAGES.find((item) => pathname?.startsWith(item.href)) ?? {
      title: SITE_CONFIG.name,
      description: SITE_CONFIG.description,
    }
  );
}

export function TopNav() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const page = useCurrentPage();
  const productName = useProductName();

  // The name is a setting, so the browser tab is named here and not in each page's metadata.
  // Next.js puts its own title back after a page change, so watch for that.
  useEffect(() => {
    const title = page.title === productName ? productName : `${page.title} · ${productName}`;
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [page.title, productName]);

  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetTrigger
          render={
            <Button variant="ghost" size="icon" className="md:hidden" />
          }
        >
          <Menu className="size-5" />
          <span className="sr-only">Open navigation</span>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="flex w-64 flex-col border-r-0 bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="flex h-16 flex-row items-center gap-2 px-5">
            <SheetTitle className="sr-only">{productName} navigation</SheetTitle>
            <Image
              src="/wso2-mark.png"
              alt=""
              width={185}
              height={185}
              className="size-8 shrink-0"
            />
            <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-tight font-semibold tracking-tight text-foreground">{productName}</p>
          </SheetHeader>
          <div className="menu-scroll min-h-0 flex-1 overflow-y-auto pt-2 pb-4">
            <p className="px-6 pb-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Menu
            </p>
            <NavLinks onNavigate={() => setMobileNavOpen(false)} />
          </div>
          <div className="border-t border-sidebar-border p-3">
            <SidebarProfile />
          </div>
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <h1 className="flex min-w-0 items-center gap-1.5 truncate text-base font-semibold text-foreground">
          {page.section && (
            <>
              <span className="hidden font-normal text-muted-foreground sm:inline">{page.section}</span>
              <ChevronRight aria-hidden className="hidden size-4 shrink-0 text-muted-foreground sm:inline" />
            </>
          )}
          <span className="truncate">{page.title}</span>
        </h1>
        <p className="truncate text-xs text-muted-foreground">{page.description}</p>
      </div>

      <div className="flex items-center gap-1">
        <NotificationBell />
        <ThemeToggle />
      </div>
    </header>
  );
}

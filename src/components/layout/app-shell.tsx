"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  GitCompare,
  Sparkles,
  Download,
  Upload,
  Menu,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useDataset } from "@/context/DatasetContext";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: BarChart3 },
  { href: "/compare", label: "Compare", icon: GitCompare },
  { href: "/narratives", label: "Narratives", icon: Sparkles },
  { href: "/export", label: "Export", icon: Download },
  { href: "/upload", label: "Upload", icon: Upload },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-1 p-3">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              isActive
                ? // 2px amber indicator on the left edge of the active item
                  "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-chart-2"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex h-16 items-center border-b border-sidebar-border px-5">
      <Link
        href="/"
        aria-label="Edu Data Stories, go to dashboard"
        className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <Logo />
      </Link>
    </div>
  );
}

/** Sidebar footer: which data is loaded, and the theme switch. */
function DataSourceFooter() {
  const { sourceName, records } = useDataset();
  return (
    <div className="mt-auto flex items-end justify-between gap-2 border-t border-sidebar-border p-4">
      <div className="min-w-0 text-xs">
        <div className="flex items-center gap-1.5 font-medium text-sidebar-foreground">
          <Database className="size-3.5 text-muted-foreground" aria-hidden />
          Data source
        </div>
        <p className="mt-1 truncate text-muted-foreground" title={sourceName}>
          {sourceName}
        </p>
        <p className="text-muted-foreground tabular-nums">
          {records.length.toLocaleString("en")} records
        </p>
      </div>
      <ThemeToggle />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <Brand />
        <NavLinks />
        <DataSourceFooter />
      </aside>

      {/* Mobile top bar + slide-out menu */}
      <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/95 px-3 md:hidden">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          <Menu />
        </Button>
        <Link href="/" aria-label="Edu Data Stories, go to dashboard">
          <Logo />
        </Link>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          className="flex w-64 flex-col gap-0 bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand />
          <NavLinks onNavigate={() => setOpen(false)} />
          <DataSourceFooter />
        </SheetContent>
      </Sheet>

      {/* Page content */}
      <main className="md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-10 md:py-10">{children}</div>
      </main>
    </div>
  );
}

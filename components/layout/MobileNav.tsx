"use client";

import * as React from "react";
import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Briefcase,
  BookOpen,
  Eye,
  LayoutDashboard,
  Layers,
  Menu,
  Search,
  Settings,
  Network,
  StickyNote,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const primaryNav = [
  { href: "/", labelKey: "overview", icon: LayoutDashboard, exact: true },
  { href: "/companies", labelKey: "companies", icon: Building2 },
  { href: "/graph", labelKey: "graph", icon: Network },
  { href: "/notes", labelKey: "notes", icon: StickyNote },
] as const;

const secondaryNav = [
  { href: "/sources", labelKey: "sources", icon: BookOpen },
  { href: "/themes", labelKey: "themes", icon: Layers },
  { href: "/portfolio", labelKey: "portfolio", icon: Briefcase },
  { href: "/watchlist", labelKey: "watchlist", icon: Eye },
  { href: "/settings", labelKey: "settings", icon: Settings },
] as const;

export function MobileNav({
  onOpenSearch,
  onNavigate,
}: {
  onOpenSearch: () => void;
  onNavigate: (href: string) => void;
}) {
  const pathname = usePathname();
  const { locale, t } = useLanguage();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const copy = {
    fr: { navigation: "Navigation principale", more: "Plus", moreTitle: "Plus de sections" },
    en: { navigation: "Primary navigation", more: "More", moreTitle: "More sections" },
    de: { navigation: "Hauptnavigation", more: "Mehr", moreTitle: "Weitere Bereiche" },
  }[locale];

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  function handleNavigation(event: MouseEvent<HTMLAnchorElement>, href: string) {
    setMoreOpen(false);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      pathname === href
    ) {
      return;
    }
    event.preventDefault();
    onNavigate(href);
  }

  const secondaryActive = secondaryNav.some((item) => isActive(item.href));

  return (
    <>
      <nav
        aria-label={copy.navigation}
        className="z-30 grid h-[4.5rem] flex-shrink-0 grid-cols-5 border-t border-border/80 bg-surface/90 px-2 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-14px_36px_rgb(0_0_0_/_0.14)] backdrop-blur-xl lg:hidden"
      >
        {primaryNav.map((item) => {
          const active = isActive(item.href, "exact" in item ? item.exact : undefined);
          const Icon = item.icon;
          const label = t(item.labelKey);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(event) => handleNavigation(event, item.href)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium transition-colors",
                active
                  ? "bg-accent-soft/60 text-accent"
                  : "text-text-muted hover:bg-surface-2/80 hover:text-text"
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-9 place-items-center rounded-lg transition-colors",
                  active && "bg-accent/10"
                )}
              >
                <Icon size={19} aria-hidden="true" />
              </span>
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={cn(
            "flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium transition-colors",
            secondaryActive
              ? "bg-accent-soft/60 text-accent"
              : "text-text-muted hover:bg-surface-2/80 hover:text-text"
          )}
        >
          <span
            className={cn(
              "grid h-8 w-9 place-items-center rounded-lg transition-colors",
              secondaryActive && "bg-accent/10"
            )}
          >
            <Menu size={19} aria-hidden="true" />
          </span>
          <span>{copy.more}</span>
        </button>
      </nav>

      <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} title={copy.moreTitle}>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onOpenSearch();
            }}
            className="col-span-2 flex min-h-12 items-center gap-3 rounded-xl border border-accent/35 bg-accent-soft/70 px-3 text-left text-sm font-medium text-text shadow-card transition-colors hover:border-accent/70"
          >
            <Search size={18} className="text-accent" aria-hidden="true" />
            {t("search")}
          </button>
          {secondaryNav.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            const label = t(item.labelKey);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(event) => handleNavigation(event, item.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 items-center gap-3 rounded-xl border px-3 text-sm font-medium shadow-card transition-colors",
                  active
                    ? "border-accent/40 bg-accent-soft/70 text-text"
                    : "border-border bg-surface text-text-muted hover:border-border-strong hover:bg-surface-2/70 hover:text-text"
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg",
                    active ? "bg-accent/10 text-accent" : "bg-surface-2 text-text-faint"
                  )}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </Dialog>
    </>
  );
}

"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Network,
  Building2,
  Briefcase,
  Eye,
  Layers,
  StickyNote,
  BookOpen,
  Settings,
  PanelLeftClose,
  PanelLeft,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/Logo";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const navSections = [
  {
    label: { fr: "Pilotage", en: "Workspace", de: "Arbeitsbereich" },
    items: [{ href: "/", labelKey: "overview", icon: LayoutDashboard, exact: true }],
  },
  {
    label: { fr: "Recherche", en: "Research", de: "Recherche" },
    items: [
      { href: "/companies", labelKey: "companies", icon: Building2 },
      { href: "/themes", labelKey: "themes", icon: Layers },
      { href: "/graph", labelKey: "graph", icon: Network },
    ],
  },
  {
    label: { fr: "Bibliothèque", en: "Library", de: "Bibliothek" },
    items: [
      { href: "/notes", labelKey: "notes", icon: StickyNote },
      { href: "/sources", labelKey: "sources", icon: BookOpen },
    ],
  },
  {
    label: { fr: "Décisions", en: "Decisions", de: "Entscheidungen" },
    items: [
      { href: "/portfolio", labelKey: "portfolio", icon: Briefcase },
      { href: "/watchlist", labelKey: "watchlist", icon: Eye },
    ],
  },
] as const;

const bottomNav = [{ href: "/settings", labelKey: "settings", icon: Settings }] as const;

export function AppSidebar({
  collapsed,
  onToggle,
  lightMode,
  onToggleTheme,
  onNavigate,
}: {
  collapsed: boolean;
  onToggle: () => void;
  lightMode: boolean;
  onToggleTheme: () => void;
  onNavigate: (href: string) => void;
}) {
  const pathname = usePathname();
  const { locale, t } = useLanguage();

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  }

  function handleNavigation(event: MouseEvent<HTMLAnchorElement>, href: string) {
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

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-border bg-surface/60 transition-all duration-200",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center border-b border-border px-4",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        {!collapsed && (
          <Link
            href="/"
            onClick={(event) => handleNavigation(event, "/")}
            className="flex items-center gap-2 text-lg font-semibold lowercase tracking-tight text-text"
          >
            <Logo size={22} className="text-text-muted" />
            gootm
          </Link>
        )}
        <button
          onClick={onToggle}
          className="rounded-md p-1.5 text-text-faint transition-colors hover:bg-surface-2 hover:text-text"
          aria-label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
        >
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto p-2 py-3">
        {navSections.map((section) => (
          <div key={section.label.fr} className="space-y-0.5">
            {!collapsed && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-faint">
                {section.label[locale]}
              </p>
            )}
            {section.items.map((item) => {
              const active = isActive(item.href, "exact" in item ? item.exact : undefined);
              const Icon = item.icon;
              const label = t(item.labelKey);
              return (
                <Link
                  key={item.labelKey}
                  href={item.href}
                  onClick={(event) => handleNavigation(event, item.href)}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? label : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-surface-2 text-text shadow-sm"
                      : "text-text-muted hover:bg-surface-2 hover:text-text"
                  )}
                >
                  <Icon size={18} aria-hidden="true" className="flex-shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="space-y-0.5 border-t border-border p-2">
        <button
          type="button"
          role="switch"
          aria-checked={lightMode}
          aria-label={lightMode ? t("switchToDark") : t("switchToLight")}
          title={collapsed ? (lightMode ? t("lightMode") : t("darkMode")) : undefined}
          onClick={onToggleTheme}
          className={cn(
            "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-text",
            collapsed && "justify-center px-0"
          )}
        >
          {lightMode ? (
            <Sun size={18} aria-hidden="true" className="flex-shrink-0" />
          ) : (
            <Moon size={18} aria-hidden="true" className="flex-shrink-0" />
          )}
          {!collapsed && (
            <span className="flex-1 text-left">{lightMode ? t("lightMode") : t("darkMode")}</span>
          )}
        </button>
        {bottomNav.map((item) => {
          const Icon = item.icon;
          const label = t(item.labelKey);
          const active = item.labelKey === "settings" && isActive(item.href);
          return (
            <Link
              key={item.labelKey}
              href={item.href}
              onClick={(event) => handleNavigation(event, item.href)}
              aria-current={active ? "page" : undefined}
              title={collapsed ? label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                collapsed && "justify-center px-0",
                active
                  ? "bg-surface-2 text-text"
                  : "text-text-muted hover:bg-surface-2 hover:text-text"
              )}
            >
              <Icon size={18} aria-hidden="true" className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}

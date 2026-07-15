"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Share2,
  Building2,
  Briefcase,
  Eye,
  Layers,
  StickyNote,
  Download,
  Settings,
  PanelLeftClose,
  PanelLeft,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";

const mainNav = [
  { href: "/", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: "/graph", label: "Graphe", icon: Share2 },
  { href: "/companies", label: "Entreprises", icon: Building2 },
  { href: "/portfolio", label: "Portefeuille", icon: Briefcase },
  { href: "/watchlist", label: "Liste de suivi", icon: Eye },
  { href: "/themes", label: "Thèmes", icon: Layers },
  { href: "/notes", label: "Notes", icon: StickyNote },
];

const bottomNav = [
  { href: "/settings", label: "Exporter les données", icon: Download },
  { href: "/settings", label: "Paramètres", icon: Settings },
];

export function AppSidebar({
  collapsed,
  onToggle,
  lightMode,
  onToggleTheme,
}: {
  collapsed: boolean;
  onToggle: () => void;
  lightMode: boolean;
  onToggleTheme: () => void;
}) {
  const pathname = usePathname();

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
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
          <Link href="/" className="text-lg font-semibold lowercase tracking-tight text-text">
            gootm
          </Link>
        )}
        <button
          onClick={onToggle}
          className="rounded-md p-1.5 text-text-faint transition-colors hover:bg-surface-2 hover:text-text"
          aria-label={collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"}
        >
          {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {mainNav.map((item) => {
          const active = isActive(item.href, item.exact);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                collapsed && "justify-center px-0",
                active
                  ? "bg-surface-2 text-text"
                  : "text-text-muted hover:bg-surface-2 hover:text-text"
              )}
            >
              <Icon size={18} aria-hidden="true" className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-0.5 border-t border-border p-2">
        <button
          type="button"
          role="switch"
          aria-checked={lightMode}
          aria-label={lightMode ? "Désactiver le mode clair" : "Activer le mode clair"}
          title={collapsed ? (lightMode ? "Mode clair activé" : "Mode sombre activé") : undefined}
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
          {!collapsed && <span className="flex-1 text-left">Mode clair</span>}
          <span
            aria-hidden="true"
            className={cn(
              "relative h-5 w-9 flex-shrink-0 rounded-full transition-colors",
              lightMode ? "bg-accent" : "bg-border-strong"
            )}
          >
            <span
              style={{
                left: 2,
                transform: lightMode ? "translateX(16px)" : "translateX(0)",
                transition: "transform 200ms",
              }}
              className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm"
            />
          </span>
        </button>
        {bottomNav.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-text",
                collapsed && "justify-center px-0"
              )}
            >
              <Icon size={18} aria-hidden="true" className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}

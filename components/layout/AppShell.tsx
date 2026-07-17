"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { MobileNav } from "./MobileNav";
import { GlobalSearch } from "./GlobalSearch";
import { LogoLoader } from "@/components/shared/LogoLoader";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, t } = useLanguage();
  const [collapsed, setCollapsed] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [lightMode, setLightMode] = React.useState(false);
  const [isNavigating, startNavigation] = React.useTransition();

  React.useEffect(() => {
    const savedTheme = window.localStorage.getItem("gootm-theme");
    const isLight = savedTheme === "light";
    setLightMode(isLight);
    document.documentElement.dataset.theme = isLight ? "light" : "dark";
  }, []);

  function toggleTheme() {
    setLightMode((current) => {
      const next = !current;
      document.documentElement.dataset.theme = next ? "light" : "dark";
      window.localStorage.setItem("gootm-theme", next ? "light" : "dark");
      return next;
    });
  }

  React.useEffect(() => {
    const openSearch = () => setSearchOpen(true);
    window.addEventListener("gootm:open-search", openSearch);
    return () => window.removeEventListener("gootm:open-search", openSearch);
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (mod && e.key.toLowerCase() === "n") {
        const target = e.target instanceof HTMLElement ? e.target : null;
        const isEditing =
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          target?.isContentEditable ||
          !!target?.closest('[contenteditable="true"], [role="textbox"]');
        if (isEditing) return;
        e.preventDefault();
        window.dispatchEvent(new Event("gootm:new-note"));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (pathname.startsWith("/shared/graphs/")) {
    return (
      <main id="main-content" tabIndex={-1} className="h-dvh overflow-hidden">
        {children}
      </main>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-transparent">
      <a
        href="#main-content"
        className="sr-only fixed left-3 top-3 z-[100] rounded-md bg-accent px-3 py-2 text-sm font-medium text-white focus:not-sr-only"
      >
        {{ fr: "Aller au contenu", en: "Skip to content", de: "Zum Inhalt springen" }[locale]}
      </a>
      <div className="relative z-40 hidden lg:block">
        <AppSidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
          lightMode={lightMode}
          onToggleTheme={toggleTheme}
          onNavigate={(href) => {
            startNavigation(() => router.push(href));
          }}
        />
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <TopBar onOpenSearch={() => setSearchOpen(true)} />
        <div className="relative min-h-0 flex-1">
          <main
            id="main-content"
            tabIndex={-1}
            className="h-full overflow-y-auto overscroll-contain"
          >
            {children}
          </main>
          {isNavigating && <LogoLoader label={t("loadingPage")} overlay />}
        </div>
        <MobileNav
          onOpenSearch={() => setSearchOpen(true)}
          onNavigate={(href) => {
            startNavigation(() => router.push(href));
          }}
        />
      </div>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

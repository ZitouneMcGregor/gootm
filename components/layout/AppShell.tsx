"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { GlobalSearch } from "./GlobalSearch";
import { quickCreateNote } from "@/app/actions/note";
import { LogoLoader } from "@/components/shared/LogoLoader";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [collapsed, setCollapsed] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [lightMode, setLightMode] = React.useState(false);
  const [isCreatingNote, startCreateNote] = React.useTransition();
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
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (mod && e.key.toLowerCase() === "n") {
        // Évite de capturer les champs de saisie n'ayant pas besoin du raccourci.
        e.preventDefault();
        startCreateNote(() => {
          quickCreateNote();
        });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden">
      <div className="hidden sm:block">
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
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenSearch={() => setSearchOpen(true)} />
        <div className="relative min-h-0 flex-1">
          <main className="h-full overflow-y-auto">{children}</main>
          {(isNavigating || isCreatingNote) && <LogoLoader label={t("loadingPage")} overlay />}
        </div>
      </div>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

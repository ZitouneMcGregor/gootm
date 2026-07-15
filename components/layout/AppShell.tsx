"use client";

import * as React from "react";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { GlobalSearch } from "./GlobalSearch";
import { quickCreateNote } from "@/app/actions/note";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [lightMode, setLightMode] = React.useState(false);
  const [, startTransition] = React.useTransition();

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
        startTransition(() => {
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
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenSearch={() => setSearchOpen(true)} />
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

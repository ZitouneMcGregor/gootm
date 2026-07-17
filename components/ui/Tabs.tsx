"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  value: string;
  label: string;
}

export interface TabsProps {
  tabs: TabItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

export function Tabs({ tabs, value, onValueChange, className }: TabsProps) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = tabs.findIndex((tab) => tab.value === value);

  function activate(index: number) {
    const next = tabs[index];
    if (!next) return;
    onValueChange(next.value);
    tabRefs.current[index]?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    if (tabs.length === 0) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      activate(nextIndex);
    }
  }

  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      className={cn(
        "flex max-w-full gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-border bg-surface-2/55 p-1",
        className
      )}
    >
      {tabs.map((t, index) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active || (activeIndex === -1 && index === 0) ? 0 : -1}
            onClick={() => onValueChange(t.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "relative shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-medium transition-all duration-150",
              active
                ? "border-border-strong bg-surface text-text shadow-sm"
                : "border-transparent text-text-muted hover:bg-surface/55 hover:text-text"
            )}
          >
            {active && (
              <span
                className="absolute inset-x-3 -bottom-px h-px rounded-full bg-accent"
                aria-hidden="true"
              />
            )}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

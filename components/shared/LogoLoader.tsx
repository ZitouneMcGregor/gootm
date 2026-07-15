import * as React from "react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

export function LogoLoader({
  label = "Chargement…",
  overlay = false,
}: {
  label?: React.ReactNode;
  overlay?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={typeof label === "string" ? label : undefined}
      className={cn(
        "flex h-full w-full items-center justify-center",
        overlay && "absolute inset-0 z-20 bg-bg/70 backdrop-blur-sm"
      )}
    >
      <Logo size={52} animated className="text-text-muted" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

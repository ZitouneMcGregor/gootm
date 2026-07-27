"use client";

import * as React from "react";
import { EntityMark } from "@/components/shared/EntityMark";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "h-8 w-8 rounded-lg p-1.5",
  md: "h-10 w-10 rounded-xl p-2",
  lg: "h-12 w-12 rounded-xl p-2.5",
} as const;

function faviconFrom(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return new URL("/favicon.ico", parsed.origin).toString();
  } catch {
    return null;
  }
}

/**
 * Repère visuel d'une entreprise ou d'une publication. Le favicon est chargé
 * directement depuis le domaine concerné ; aucun service d'images tiers n'est
 * utilisé. En cas d'absence ou d'erreur, le monogramme local reste visible.
 */
export function NetworkMark({
  name,
  ticker,
  url,
  size = "md",
  className,
}: {
  name: string;
  ticker?: string | null;
  url?: string | null;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const favicon = React.useMemo(() => faviconFrom(url), [url]);
  const [failed, setFailed] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [favicon]);

  if (!favicon || failed) {
    return <EntityMark name={name} ticker={ticker} size={size} className={className} />;
  }

  return (
    <span aria-hidden="true" className={cn("relative inline-flex flex-shrink-0", className)}>
      <EntityMark name={name} ticker={ticker} size={size} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={favicon}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={cn(
          "absolute inset-0 border border-border bg-surface-2 object-contain shadow-sm transition-opacity duration-150",
          sizeClasses[size],
          loaded ? "opacity-100" : "opacity-0"
        )}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </span>
  );
}

import { cn } from "@/lib/utils";

const MARK_COLORS = ["#5b8db8", "#6f9e8e", "#8a7fb0", "#b08b5d", "#a17178", "#738eaa"];

const sizeClasses = {
  sm: "h-8 w-8 rounded-lg text-[10px]",
  md: "h-10 w-10 rounded-xl text-[11px]",
  lg: "h-12 w-12 rounded-xl text-xs",
} as const;

function hashLabel(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function markLabel(name: string, ticker?: string | null): string {
  const normalizedTicker = ticker
    ?.trim()
    .toUpperCase()
    .split(/[.:-]/)[0]
    .replace(/[^\p{L}\p{N}]/gu, "")
    .slice(0, 3);

  if (normalizedTicker) return normalizedTicker;

  const words = name
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);

  if (words.length > 1) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return (words[0]?.slice(0, 2) || "—").toUpperCase();
}

export function EntityMark({
  name,
  ticker,
  size = "md",
  className,
}: {
  name: string;
  ticker?: string | null;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const label = markLabel(name, ticker);
  const color = MARK_COLORS[hashLabel(`${name}:${ticker ?? ""}`) % MARK_COLORS.length];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex flex-shrink-0 items-center justify-center border font-semibold uppercase leading-none tracking-[-0.025em] shadow-sm",
        sizeClasses[size],
        className
      )}
      style={{
        color,
        background: `color-mix(in srgb, ${color} 13%, var(--color-surface-2))`,
        borderColor: `color-mix(in srgb, ${color} 30%, var(--color-border))`,
      }}
    >
      {label}
    </span>
  );
}

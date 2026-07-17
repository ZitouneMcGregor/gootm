import * as React from "react";

/** Sommets d'un hexagone (plat-haut) centré en (32,32). */
function hexPoints(radius: number, rotationDeg = 0): string {
  const cx = 32;
  const cy = 32;
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i + rotationDeg);
    points.push(
      `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`
    );
  }
  return points.join(" ");
}

/**
 * Logo Gootm — réseau concentrique avec un cœur accentué.
 * `animated` fait tourner les anneaux et pulser le cœur (état de chargement).
 */
export function Logo({
  size = 28,
  className,
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Gootm"
    >
      <polygon
        points={hexPoints(27)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={5}
        strokeLinejoin="round"
        className={animated ? "logo-ring-outer" : undefined}
      />
      <polygon
        points={hexPoints(17)}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.8}
        strokeWidth={5}
        strokeLinejoin="round"
        className={animated ? "logo-ring-mid" : undefined}
      />
      <polygon
        points={hexPoints(8)}
        fill="var(--color-accent)"
        className={animated ? "logo-core" : undefined}
      />
    </svg>
  );
}

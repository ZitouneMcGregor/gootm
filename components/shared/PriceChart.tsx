"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";
import type { HistoryPoint } from "@/lib/quotes";

const VIEW_W = 600;
const VIEW_H = 200;
const PAD = 6;

/**
 * Courbe de cours SVG légère : aire remplie, ligne de référence (premier point)
 * et survol avec info-bulle (date + cours).
 */
export function PriceChart({
  points,
  currency,
  className,
}: {
  points: HistoryPoint[];
  currency?: string | null;
  className?: string;
}) {
  const [hover, setHover] = React.useState<number | null>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);

  if (points.length < 2) {
    return (
      <div className={cn("flex h-44 items-center justify-center text-sm text-text-faint", className)}>
        Pas d&apos;historique disponible.
      </div>
    );
  }

  const values = points.map((p) => p.c);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => PAD + (i / (points.length - 1)) * (VIEW_W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - min) / span) * (VIEW_H - PAD * 2);

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(2)},${y(p.c).toFixed(2)}`).join("");
  const area = `${line}L${x(points.length - 1).toFixed(2)},${VIEW_H - PAD}L${x(0).toFixed(2)},${VIEW_H - PAD}Z`;

  const first = points[0].c;
  const last = points[points.length - 1].c;
  const up = last >= first;
  const changePct = first ? ((last - first) / first) * 100 : null;

  function indexFromEvent(e: React.MouseEvent) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    const ratio = (e.clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1))));
  }

  const hovered = hover !== null ? points[hover] : null;
  const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <div className={cn("relative", className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="none"
        className={cn("h-44 w-full", up ? "text-positive" : "text-negative")}
        onMouseMove={(e) => setHover(indexFromEvent(e))}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label={`Évolution du cours : ${formatMoney(first, currency)} → ${formatMoney(last, currency)}`}
      >
        <path d={area} fill="currentColor" fillOpacity={0.08} stroke="none" />
        {/* Référence : premier cours de la période */}
        <line
          x1={PAD}
          x2={VIEW_W - PAD}
          y1={y(first)}
          y2={y(first)}
          stroke="currentColor"
          strokeOpacity={0.25}
          strokeWidth={1}
          strokeDasharray="4 4"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          vectorEffect="non-scaling-stroke"
        />
        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={PAD}
            y2={VIEW_H - PAD}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* Info-bulle de survol */}
      {hovered && (
        <div
          className="pointer-events-none absolute top-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-border-strong bg-surface px-2 py-1 text-xs shadow-lg"
          style={{
            left: `${Math.min(92, Math.max(8, ((hover ?? 0) / (points.length - 1)) * 100))}%`,
          }}
        >
          <span className="font-medium text-text">{formatMoney(hovered.c, currency)}</span>
          <span className="ml-1.5 text-text-faint">{dateFmt.format(new Date(hovered.t * 1000))}</span>
        </div>
      )}

      {/* Bornes de la période */}
      <div className="mt-1 flex items-center justify-between text-[11px] text-text-faint">
        <span>{dateFmt.format(new Date(points[0].t * 1000))}</span>
        {changePct !== null && (
          <span className={up ? "text-positive" : "text-negative"}>
            {`${changePct >= 0 ? "+" : ""}${changePct.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} % sur la période`}
          </span>
        )}
        <span>{dateFmt.format(new Date(points[points.length - 1].t * 1000))}</span>
      </div>
    </div>
  );
}

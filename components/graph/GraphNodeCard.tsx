"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { NODE_KIND_META } from "./graph-meta";
import { NODE_TYPE_LABELS } from "@/lib/labels";

export interface GraphNodeData {
  label: string;
  kind: string;
  subLabel?: string;
  isDimmed?: boolean;
  isConnected?: boolean;
  country?: string | null;
  peaEligible?: boolean | null;
  [key: string]: unknown;
}

function GraphNodeCardInner({ data, selected }: NodeProps) {
  const d = data as GraphNodeData;
  const meta = NODE_KIND_META[d.kind] ?? NODE_KIND_META.TENDANCE;
  const Icon = meta.icon;

  return (
    <div
      className="flex min-w-[164px] max-w-[230px] items-center gap-2.5 rounded-xl border bg-surface px-3 py-2.5 shadow-sm transition-[border-color,box-shadow,opacity,transform] duration-200"
      style={{
        borderColor: selected
          ? meta.color
          : d.isConnected
            ? `${meta.color}88`
            : "var(--color-border)",
        boxShadow: selected
          ? `0 0 0 2px ${meta.color}33, 0 12px 28px rgba(0, 0, 0, 0.26)`
          : d.isConnected
            ? `0 6px 20px rgba(0, 0, 0, 0.16)`
            : undefined,
        opacity: d.isDimmed ? 0.28 : 1,
        transform: selected ? "translateY(-2px)" : undefined,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-0"
        style={{
          background: selected || d.isConnected ? meta.color : "var(--color-border-strong)",
        }}
      />
      <span
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
        style={{ background: `${meta.color}22`, color: meta.color }}
      >
        <Icon size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold tracking-[-0.01em] text-text">{d.label}</div>
        {d.kind === "ENTREPRISE" ? (
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[10px] uppercase tracking-wide">
            <span className="max-w-[92px] truncate text-text-faint">
              {d.country ?? "Pays à renseigner"}
            </span>
            <span
              className={
                d.peaEligible === true
                  ? "rounded bg-positive-soft px-1.5 py-0.5 font-semibold text-positive"
                  : d.peaEligible === false
                    ? "rounded bg-surface-2 px-1.5 py-0.5 font-semibold text-text-faint"
                    : "rounded border border-border px-1.5 py-0.5 font-semibold text-text-faint"
              }
            >
              {d.peaEligible === true ? "PEA" : d.peaEligible === false ? "Non PEA" : "PEA ?"}
            </span>
          </div>
        ) : (
          <div className="truncate text-[10px] uppercase tracking-wide text-text-faint">
            {d.subLabel ?? NODE_TYPE_LABELS[d.kind] ?? d.kind}
          </div>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-0"
        style={{
          background: selected || d.isConnected ? meta.color : "var(--color-border-strong)",
        }}
      />
    </div>
  );
}

export const GraphNodeCard = memo(GraphNodeCardInner);

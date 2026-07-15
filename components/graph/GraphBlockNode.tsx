"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { SquareDashed } from "lucide-react";

interface GraphBlockData {
  label: string;
  description?: string | null;
  [key: string]: unknown;
}

function GraphBlockNodeInner({ data, selected }: NodeProps) {
  const block = data as GraphBlockData;

  return (
    <div
      className="h-full w-full overflow-hidden rounded-xl border-2 border-dashed bg-surface/75 shadow-sm backdrop-blur-sm transition-[border-color,box-shadow]"
      style={{
        borderColor: selected ? "var(--color-accent)" : "var(--color-border-strong)",
        boxShadow: selected ? "0 0 0 3px var(--color-accent-soft)" : undefined,
      }}
    >
      <Handle
        id="left"
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-surface !bg-accent"
      />
      <Handle
        id="top"
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !border-2 !border-surface !bg-accent"
      />

      <div className="flex items-center gap-2 border-b border-border/80 bg-surface-2/80 px-3 py-2 text-sm font-semibold text-text">
        <SquareDashed size={15} className="flex-shrink-0 text-text-muted" aria-hidden="true" />
        <span className="truncate">{block.label}</span>
      </div>
      {block.description && (
        <p className="line-clamp-4 px-3 py-2 text-xs leading-relaxed text-text-muted">
          {block.description}
        </p>
      )}

      <Handle
        id="right"
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-surface !bg-accent"
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2 !border-surface !bg-accent"
      />
    </div>
  );
}

export const GraphBlockNode = memo(GraphBlockNodeInner);

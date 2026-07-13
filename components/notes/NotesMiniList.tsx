import Link from "next/link";
import { StickyNote } from "lucide-react";
import { NOTE_TYPE_LABELS } from "@/lib/labels";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDate } from "@/lib/utils";

interface MiniNote {
  id: string;
  title: string;
  type: string;
  updatedAt: Date;
}

export function NotesMiniList({ notes }: { notes: MiniNote[] }) {
  if (notes.length === 0) {
    return (
      <EmptyState
        icon={StickyNote}
        title="Aucune note liée"
        description="Rédige une note pour consigner tes observations."
      />
    );
  }
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
      {notes.map((n) => (
        <li key={n.id}>
          <Link
            href={`/notes/${n.id}`}
            className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2"
          >
            <StickyNote size={15} className="flex-shrink-0 text-text-faint" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate font-medium text-text">{n.title}</span>
            <span className="text-xs text-text-faint">{NOTE_TYPE_LABELS[n.type] ?? n.type}</span>
            <span className="text-xs text-text-faint">{formatDate(n.updatedAt)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

import Link from "next/link";
import { StickyNote } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { LocalizedDate, LocalizedText } from "@/components/i18n/LocalizedText";
import { LocalizedNoteType } from "@/components/i18n/DomainLabel";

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
        title={
          <LocalizedText
            copy={{
              fr: "Aucune note liée",
              en: "No linked notes",
              de: "Keine verknüpften Notizen",
            }}
          />
        }
        description={
          <LocalizedText
            copy={{
              fr: "Rédige une note pour consigner tes observations.",
              en: "Write a note to capture your observations.",
              de: "Schreibe eine Notiz, um deine Beobachtungen festzuhalten.",
            }}
          />
        }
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
            <span className="text-xs text-text-faint">
              <LocalizedNoteType value={n.type} />
            </span>
            <span className="text-xs text-text-faint">
              <LocalizedDate value={n.updatedAt} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

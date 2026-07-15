import Link from "next/link";
import { StickyNote } from "lucide-react";
import {
  listNotes,
  getCompanyOptions,
  getThemeOptions,
  getAllTags,
  type NoteFilters,
} from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { NoteTypeBadge } from "@/components/shared/Badges";
import { NotesFilters } from "@/components/notes/NotesFilters";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { LocalizedDate, LocalizedText, type LocalizedCopy } from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

const copy = {
  title: { fr: "Notes", en: "Notes", de: "Notizen" },
  subtitle: {
    fr: "Toutes tes notes de recherche en Markdown.",
    en: "All your research notes in Markdown.",
    de: "Alle deine Recherchenotizen in Markdown.",
  },
  noMatch: { fr: "Aucune note ne correspond", en: "No notes match", de: "Keine passenden Notizen" },
  adjustFilters: {
    fr: "Ajuste les filtres.",
    en: "Adjust the filters.",
    de: "Passe die Filter an.",
  },
  noneYet: { fr: "Aucune note pour le moment", en: "No notes yet", de: "Noch keine Notizen" },
  writeFirst: {
    fr: "Rédige ta première note pour consigner tes recherches.",
    en: "Write your first note to capture your research.",
    de: "Schreibe deine erste Notiz, um deine Recherche festzuhalten.",
  },
} satisfies Record<string, LocalizedCopy>;

function T({ id }: { id: keyof typeof copy }) {
  return <LocalizedText copy={copy[id]} />;
}

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filters: NoteFilters = {
    q: sp.q,
    type: sp.type,
    companyId: sp.companyId,
    themeId: sp.themeId,
    tag: sp.tag,
  };
  const [notes, companies, themes, tags] = await Promise.all([
    listNotes(filters),
    getCompanyOptions(),
    getThemeOptions(),
    getAllTags(),
  ]);
  const hasFilters = !!(sp.q || sp.type || sp.companyId || sp.themeId || sp.tag);

  return (
    <div className="mx-auto w-full max-w-[1920px] space-y-5 p-6">
      <PageHeader
        title={<T id="title" />}
        subtitle={<T id="subtitle" />}
        actions={<NewNoteButton />}
      />

      <NotesFilters companies={companies} themes={themes} tags={tags.map((t) => t.name)} />

      {notes.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={StickyNote}
            title={<T id="noMatch" />}
            description={<T id="adjustFilters" />}
          />
        ) : (
          <EmptyState
            icon={StickyNote}
            title={<T id="noneYet" />}
            description={<T id="writeFirst" />}
            action={<NewNoteButton />}
          />
        )
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {notes.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/notes/${n.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
                >
                  <StickyNote
                    size={15}
                    className="flex-shrink-0 text-text-faint"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-medium text-text">{n.title}</span>
                      <NoteTypeBadge type={n.type} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-faint">
                      {n.company && <span>{n.company.name}</span>}
                      {n.theme && <span>{n.theme.name}</span>}
                      {n.tags.map((t) => (
                        <Badge key={t.id} tone="neutral">
                          #{t.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <span className="flex-shrink-0 text-xs text-text-faint">
                    <LocalizedDate value={n.updatedAt} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

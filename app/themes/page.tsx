import Link from "next/link";
import { Layers } from "lucide-react";
import { listThemes } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card } from "@/components/ui/Card";
import { ThemeStatusBadge } from "@/components/shared/Badges";
import { NewThemeButton } from "@/components/themes/NewThemeButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { LocalizedDate, LocalizedText, type LocalizedCopy } from "@/components/i18n/LocalizedText";

export const dynamic = "force-dynamic";

const copy = {
  title: { fr: "Thèmes", en: "Themes", de: "Themen" },
  subtitle: {
    fr: "Les tendances et sujets qui structurent ta recherche.",
    en: "The trends and topics that shape your research.",
    de: "Trends und Themen, die deine Recherche strukturieren.",
  },
  search: { fr: "Rechercher un thème…", en: "Search themes…", de: "Themen suchen…" },
  noMatch: { fr: "Aucun thème ne correspond", en: "No themes match", de: "Keine passenden Themen" },
  tryAnother: {
    fr: "Essaie un autre terme.",
    en: "Try another search term.",
    de: "Versuche einen anderen Suchbegriff.",
  },
  noneYet: { fr: "Aucun thème pour le moment", en: "No themes yet", de: "Noch keine Themen" },
  createFirst: {
    fr: "Crée ton premier thème pour regrouper tes recherches par tendance.",
    en: "Create your first theme to group research by trend.",
    de: "Erstelle dein erstes Thema, um Recherchen nach Trends zu gruppieren.",
  },
  modifiedOn: { fr: "Modifié le", en: "Modified", de: "Geändert am" },
} satisfies Record<string, LocalizedCopy>;

function T({ id, values }: { id: keyof typeof copy; values?: Record<string, React.ReactNode> }) {
  return <LocalizedText copy={copy[id]} values={values} />;
}

function NoteCount({ count }: { count: number }) {
  return (
    <>
      {count}{" "}
      <LocalizedText
        copy={{
          fr: count === 1 ? "note" : "notes",
          en: count === 1 ? "note" : "notes",
          de: count === 1 ? "Notiz" : "Notizen",
        }}
      />
    </>
  );
}

export default async function ThemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const themes = await listThemes(sp.q);

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
      <PageHeader
        title={<T id="title" />}
        subtitle={<T id="subtitle" />}
        actions={<NewThemeButton />}
      />

      <SearchInput localizedPlaceholder={copy.search} />

      {themes.length === 0 ? (
        sp.q ? (
          <EmptyState
            icon={Layers}
            title={<T id="noMatch" />}
            description={<T id="tryAnother" />}
          />
        ) : (
          <EmptyState
            icon={Layers}
            title={<T id="noneYet" />}
            description={<T id="createFirst" />}
            action={<NewThemeButton />}
          />
        )
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {themes.map((t) => (
            <Link key={t.id} href={`/themes/${t.id}`}>
              <Card className="group h-full px-4 py-3.5 transition-colors hover:border-border-strong">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate font-medium text-text">{t.name}</h3>
                  <ThemeStatusBadge status={t.status} />
                </div>
                {t.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-text-muted">{t.description}</p>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-text-faint">
                  <span>
                    <NoteCount count={t._count.notes} />
                  </span>
                  <span>
                    <T id="modifiedOn" /> <LocalizedDate value={t.updatedAt} />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

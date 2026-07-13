import Link from "next/link";
import { Layers } from "lucide-react";
import { listThemes } from "@/lib/queries";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card } from "@/components/ui/Card";
import { ThemeStatusBadge } from "@/components/shared/Badges";
import { NewThemeButton } from "@/components/themes/NewThemeButton";
import { SearchInput } from "@/components/shared/SearchInput";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ThemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const themes = await listThemes(sp.q);

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6">
      <PageHeader
        title="Thèmes"
        subtitle="Les tendances et sujets qui structurent ta recherche."
        actions={<NewThemeButton />}
      />

      <SearchInput placeholder="Rechercher un thème…" />

      {themes.length === 0 ? (
        sp.q ? (
          <EmptyState icon={Layers} title="Aucun thème ne correspond" description="Essaie un autre terme." />
        ) : (
          <EmptyState
            icon={Layers}
            title="Aucun thème pour le moment"
            description="Crée ton premier thème pour regrouper tes recherches par tendance."
            action={<NewThemeButton />}
          />
        )
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {themes.map((t) => (
            <Link key={t.id} href={`/themes/${t.id}`}>
              <Card className="group h-full px-4 py-3.5 transition-colors hover:border-border-strong">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate font-medium text-text group-hover:text-white">{t.name}</h3>
                  <ThemeStatusBadge status={t.status} />
                </div>
                {t.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-text-muted">{t.description}</p>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-text-faint">
                  <span>{t._count.notes} note(s)</span>
                  <span>Modifié le {formatDate(t.updatedAt)}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import {
  listNotes,
  listNoteFolders,
  getNoteCounts,
  getCompanyOptions,
  getThemeOptions,
  getAllTags,
  type NoteFilters,
} from "@/lib/queries";
import { NotesWorkspace } from "@/components/notes/NotesWorkspace";

export const dynamic = "force-dynamic";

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
    folderId: sp.folder,
  };
  const [notes, folders, counts, companies, themes, tags] = await Promise.all([
    listNotes(filters),
    listNoteFolders(),
    getNoteCounts(),
    getCompanyOptions(),
    getThemeOptions(),
    getAllTags(),
  ]);
  const hasFilters = !!(sp.q || sp.type || sp.companyId || sp.themeId || sp.tag);

  return (
    <NotesWorkspace
      notes={notes}
      folders={folders}
      counts={counts}
      companies={companies}
      themes={themes}
      tags={tags.map((t) => t.name)}
      activeFolder={sp.folder}
      hasFilters={hasFilters}
    />
  );
}

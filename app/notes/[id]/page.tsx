import { notFound } from "next/navigation";
import { getNote, getCompanyOptions, getThemeOptions, listNoteFolders } from "@/lib/queries";
import { NoteEditor } from "@/components/notes/NoteEditor";

export const dynamic = "force-dynamic";

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [note, companies, themes, folders] = await Promise.all([
    getNote(id),
    getCompanyOptions(),
    getThemeOptions(),
    listNoteFolders(),
  ]);
  if (!note) notFound();

  // Options de dossiers aplaties avec indentation (hiérarchie visible dans le select).
  const byParent = new Map<string | null, typeof folders>();
  for (const folder of folders) {
    const key = folder.parentId ?? null;
    const bucket = byParent.get(key);
    if (bucket) bucket.push(folder);
    else byParent.set(key, [folder]);
  }
  const folderOptions: { value: string; label: string }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const folder of byParent.get(parentId) ?? []) {
      const prefix = depth > 0 ? `${"  ".repeat(depth)}› ` : "";
      folderOptions.push({
        value: folder.id,
        label: `${prefix}${folder.emoji ? `${folder.emoji} ` : ""}${folder.name}`,
      });
      walk(folder.id, depth + 1);
    }
  };
  walk(null, 0);

  return <NoteEditor note={note} companies={companies} themes={themes} folders={folderOptions} />;
}

import { notFound } from "next/navigation";
import { getNote, getCompanyOptions, getThemeOptions } from "@/lib/queries";
import { NoteEditor } from "@/components/notes/NoteEditor";

export const dynamic = "force-dynamic";

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [note, companies, themes] = await Promise.all([
    getNote(id),
    getCompanyOptions(),
    getThemeOptions(),
  ]);
  if (!note) notFound();

  return <NoteEditor note={note} companies={companies} themes={themes} />;
}

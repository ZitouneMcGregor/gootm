import { exportAllData } from "@/lib/queries";
import { readObject } from "@/lib/storage";
import { zipCentralDirectory, zipLocalEntry, type ZipCentralEntry } from "@/lib/zip-stream";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function safeFilename(filename: string): string {
  return (
    filename
      .normalize("NFKC")
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 140) || "fichier"
  );
}

export async function GET() {
  const payload = await exportAllData();
  const attachments = payload.data.attachments;
  const archivedAttachments: Array<
    (typeof attachments)[number] & {
      archivePath: string | null;
      included: boolean;
    }
  > = [];

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const centralEntries: ZipCentralEntry[] = [];
      let offset = 0;

      const enqueueEntry = (name: string, data: Buffer, modifiedAt?: Date) => {
        const entry = zipLocalEntry({ name, data, modifiedAt, offset });
        for (const chunk of entry.chunks) controller.enqueue(chunk);
        centralEntries.push(entry.central);
        offset += entry.byteLength;
      };

      try {
        for (const attachment of attachments) {
          const data = await readObject(attachment.key);
          const archivePath = data
            ? `files/${attachment.id}-${safeFilename(attachment.filename)}`
            : null;
          archivedAttachments.push({
            ...attachment,
            archivePath,
            included: data !== null,
          });
          if (data && archivePath) {
            enqueueEntry(archivePath, data, new Date(attachment.createdAt));
          }
        }

        const manifest = {
          ...payload,
          format: "gootm-complete-backup",
          data: {
            ...payload.data,
            attachments: archivedAttachments,
          },
        };
        enqueueEntry(
          "gootm-export.json",
          Buffer.from(JSON.stringify(manifest, null, 2), "utf8"),
          new Date()
        );

        for (const chunk of zipCentralDirectory(centralEntries, offset)) {
          controller.enqueue(chunk);
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="gootm-backup-${stamp}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}

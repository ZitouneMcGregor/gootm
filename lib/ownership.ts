import { prisma } from "./prisma";

/** Entreprise du catalogue commun ou entreprise privée de l'utilisateur. */
export async function getVisibleCompany(userId: string, companyId: string) {
  return prisma.company.findFirst({
    where: { id: companyId, OR: [{ userId: null }, { userId }] },
  });
}

export async function isThemeOwnedByUser(userId: string, themeId: string): Promise<boolean> {
  const theme = await prisma.theme.findFirst({
    where: { id: themeId, userId },
    select: { id: true },
  });
  return theme !== null;
}

export async function isNoteOwnedByUser(userId: string, noteId: string): Promise<boolean> {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    select: { id: true },
  });
  return note !== null;
}

export async function isGraphNodeOwnedByUser(userId: string, nodeId: string): Promise<boolean> {
  const node = await prisma.graphNode.findFirst({
    where: { id: nodeId, userId },
    select: { id: true },
  });
  return node !== null;
}

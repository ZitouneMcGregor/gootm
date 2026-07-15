"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { companySchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { addNodeToDefaultGraph, nextNodePosition } from "@/lib/graph-helpers";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return companySchema.safeParse(raw);
}

export async function createCompany(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }

  try {
    const company = await prisma.company.create({ data: parsed.data });
    // Nœud de graphe associé (pour visualiser l'entreprise).
    const pos = await nextNodePosition();
    const graphNode = await prisma.graphNode.create({
      data: {
        label: company.name,
        type: "ENTREPRISE",
        companyId: company.id,
        description: company.description,
        positionX: pos.x,
        positionY: pos.y,
      },
    });
    await addNodeToDefaultGraph(graphNode.id, pos);
    revalidatePath("/companies");
    revalidatePath("/graph");
    revalidatePath("/");
    return ok({ id: company.id });
  } catch {
    return fail("Impossible de créer l'entreprise.");
  }
}

export async function updateCompany(
  id: string,
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }

  try {
    const company = await prisma.company.update({ where: { id }, data: parsed.data });
    // Garde le libellé du nœud synchronisé.
    await prisma.graphNode.updateMany({
      where: { companyId: id },
      data: { label: company.name },
    });
    revalidatePath("/companies");
    revalidatePath(`/companies/${id}`);
    revalidatePath("/graph");
    revalidatePath("/");
    return ok({ id: company.id });
  } catch {
    return fail("Impossible de mettre à jour l'entreprise.");
  }
}

/** Mise à jour partielle d'un champ Markdown (onglets Synthèse / Thèse). */
export async function updateCompanyField(
  id: string,
  field: string,
  value: string
): Promise<ActionResult<null>> {
  const allowed = new Set([
    "businessOverview",
    "productsAndServices",
    "mainCustomers",
    "mainSuppliers",
    "competitors",
    "competitiveAdvantage",
    "reasonsToFollow",
    "openQuestions",
    "investmentThesis",
  ]);
  if (!allowed.has(field)) return fail("Champ non autorisé.");
  try {
    await prisma.company.update({ where: { id }, data: { [field]: value } });
    revalidatePath(`/companies/${id}`);
    return ok(null);
  } catch {
    return fail("Impossible d'enregistrer.");
  }
}

export async function deleteCompany(id: string): Promise<ActionResult<null>> {
  try {
    await prisma.company.delete({ where: { id } });
    revalidatePath("/companies");
    revalidatePath("/graph");
    revalidatePath("/");
  } catch {
    return fail("Impossible de supprimer l'entreprise.");
  }
  redirect("/companies");
}

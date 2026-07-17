"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { riskSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getVisibleCompany } from "@/lib/ownership";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return riskSchema.safeParse(raw);
}

export async function createRisk(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du risque.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const company = await getVisibleCompany(userId, parsed.data.companyId);
    if (!company) return fail("Entreprise introuvable.");
    const risk = await prisma.risk.create({ data: { ...parsed.data, userId } });
    invalidate(TAG.risks);
    revalidatePath(`/companies/${parsed.data.companyId}`);
    return ok({ id: risk.id });
  } catch {
    return fail("Impossible d'enregistrer le risque.");
  }
}

export async function updateRisk(
  id: string,
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du risque.", zodFieldErrors(parsed.error));
  }
  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.risk.findFirst({ where: { id, userId }, select: { id: true } });
    if (!owned) return fail("Risque introuvable.");
    const company = await getVisibleCompany(userId, parsed.data.companyId);
    if (!company) return fail("Entreprise introuvable.");
    const risk = await prisma.risk.update({ where: { id }, data: parsed.data });
    invalidate(TAG.risks);
    revalidatePath(`/companies/${risk.companyId}`);
    return ok({ id: risk.id });
  } catch {
    return fail("Impossible de mettre à jour le risque.");
  }
}

export async function deleteRisk(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const risk = await prisma.risk.findFirst({ where: { id, userId } });
    if (!risk) return fail("Risque introuvable.");
    await prisma.risk.delete({ where: { id } });
    invalidate(TAG.risks);
    revalidatePath(`/companies/${risk.companyId}`);
    return ok(null);
  } catch {
    return fail("Impossible de supprimer le risque.");
  }
}

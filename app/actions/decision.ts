"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { decisionEntrySchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getVisibleCompany } from "@/lib/ownership";

function parseForm(formData: FormData) {
  return decisionEntrySchema.safeParse(Object.fromEntries(formData.entries()));
}

function revalidateDecisions(companyId: string) {
  invalidate(TAG.decisions);
  revalidatePath(`/companies/${companyId}`);
}

export async function createDecisionEntry(
  _previous: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs de la décision.", zodFieldErrors(parsed.error));
  }

  try {
    const userId = await getCurrentUserId();
    const company = await getVisibleCompany(userId, parsed.data.companyId);
    if (!company) return fail("Entreprise introuvable.");

    let thesisSnapshot = parsed.data.thesisSnapshot;
    if (!thesisSnapshot) {
      const research = await prisma.userCompany.findUnique({
        where: {
          userId_companyId: {
            userId,
            companyId: parsed.data.companyId,
          },
        },
        select: { investmentThesis: true },
      });
      thesisSnapshot = research?.investmentThesis ?? undefined;
    }

    const decision = await prisma.decisionEntry.create({
      data: {
        ...parsed.data,
        thesisSnapshot,
        userId,
      },
      select: { id: true },
    });
    revalidateDecisions(parsed.data.companyId);
    return ok(decision);
  } catch {
    return fail("Impossible d'enregistrer la décision.");
  }
}

export async function updateDecisionEntry(
  id: string,
  _previous: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs de la décision.", zodFieldErrors(parsed.error));
  }

  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.decisionEntry.findFirst({
      where: { id, userId },
      select: { id: true, companyId: true },
    });
    if (!owned || owned.companyId !== parsed.data.companyId) {
      return fail("Décision introuvable.");
    }

    const updated = await prisma.decisionEntry.updateMany({
      where: { id, userId },
      data: {
        action: parsed.data.action,
        date: parsed.data.date,
        price: parsed.data.price ?? null,
        conviction: parsed.data.conviction,
        fairValueLow: parsed.data.fairValueLow ?? null,
        fairValueHigh: parsed.data.fairValueHigh ?? null,
        rationale: parsed.data.rationale,
        invalidants: parsed.data.invalidants ?? null,
        thesisSnapshot: parsed.data.thesisSnapshot ?? null,
      },
    });
    if (updated.count !== 1) return fail("Décision introuvable.");

    revalidateDecisions(owned.companyId);
    return ok({ id });
  } catch {
    return fail("Impossible de mettre à jour la décision.");
  }
}

export async function deleteDecisionEntry(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const decision = await prisma.decisionEntry.findFirst({
      where: { id, userId },
      select: { companyId: true },
    });
    if (!decision) return fail("Décision introuvable.");

    const deleted = await prisma.decisionEntry.deleteMany({ where: { id, userId } });
    if (deleted.count !== 1) return fail("Décision introuvable.");

    revalidateDecisions(decision.companyId);
    return ok(null);
  } catch {
    return fail("Impossible de supprimer la décision.");
  }
}

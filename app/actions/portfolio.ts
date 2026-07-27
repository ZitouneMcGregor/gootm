"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { positionSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getFxRatesToEur, getQuote } from "@/lib/quotes";
import { symbolsMatch } from "@/lib/symbols";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getVisibleCompany } from "@/lib/ownership";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return positionSchema.safeParse(raw);
}

/** Retrouve l'entreprise dont le ticker correspond au symbole ("AIR" ↔ "AIR.PA"). */
async function findCompanyBySymbol(userId: string, symbol: string): Promise<string | undefined> {
  // Cherche dans le catalogue commun et les entreprises privées de l'utilisateur.
  const companies = await prisma.company.findMany({
    where: { ticker: { not: null }, OR: [{ userId: null }, { userId }] },
    select: { id: true, ticker: true },
  });
  return (
    companies.find((c) => c.ticker?.toUpperCase() === symbol.toUpperCase()) ??
    companies.find((c) => symbolsMatch(c.ticker, symbol))
  )?.id;
}

function revalidatePortfolio(companyId?: string | null) {
  invalidate(TAG.portfolio, TAG.companies);
  revalidatePath("/portfolio");
  revalidatePath("/");
  if (companyId) revalidatePath(`/companies/${companyId}`);
}

export async function createPosition(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }
  const data = parsed.data;

  try {
    const userId = await getCurrentUserId();
    const companyId = data.companyId ?? (await findCompanyBySymbol(userId, data.symbol));
    if (companyId && !(await getVisibleCompany(userId, companyId))) {
      return fail("Entreprise introuvable.");
    }
    // Devise mémorisée à l'ajout (le cours reste récupéré en direct par la suite).
    const quote = await getQuote(data.symbol);
    let buyFxRateToEur = data.buyFxRateToEur;
    if (buyFxRateToEur === undefined && quote?.currency) {
      const rates = await getFxRatesToEur([quote.currency]);
      buyFxRateToEur = rates[quote.currency];
    }

    const position = await prisma.portfolioPosition.create({
      data: {
        symbol: data.symbol,
        name: data.name,
        quantity: data.quantity,
        buyPrice: data.buyPrice,
        buyFxRateToEur: buyFxRateToEur ?? null,
        buyDate: data.buyDate,
        note: data.note,
        currency: quote?.currency ?? null,
        companyId,
        userId,
      },
    });

    // Une position suit automatiquement l'entreprise, sans écraser un workflow
    // de recherche déjà choisi par l'utilisateur.
    if (companyId) {
      await prisma.userCompany.upsert({
        where: { userId_companyId: { userId, companyId } },
        create: { userId, companyId, status: "EN_PORTEFEUILLE" },
        update: {},
      });
      revalidatePath("/companies");
    }

    revalidatePortfolio(companyId);
    return ok({ id: position.id });
  } catch {
    return fail("Impossible d'ajouter la position.");
  }
}

export async function updatePosition(
  id: string,
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }
  const data = parsed.data;

  try {
    const userId = await getCurrentUserId();
    const owned = await prisma.portfolioPosition.findFirst({
      where: { id, userId },
      select: { id: true, companyId: true, buyFxRateToEur: true },
    });
    if (!owned) return fail("Position introuvable.");
    if (data.companyId && !(await getVisibleCompany(userId, data.companyId))) {
      return fail("Entreprise introuvable.");
    }
    const quote = await getQuote(data.symbol);
    const position = await prisma.portfolioPosition.update({
      where: { id },
      data: {
        symbol: data.symbol,
        name: data.name,
        quantity: data.quantity,
        buyPrice: data.buyPrice,
        buyFxRateToEur: data.buyFxRateToEur ?? owned.buyFxRateToEur,
        buyDate: data.buyDate ?? null,
        note: data.note ?? null,
        currency: quote?.currency ?? undefined,
        companyId: data.companyId ?? null,
      },
    });
    if (position.companyId) {
      await prisma.userCompany.upsert({
        where: { userId_companyId: { userId, companyId: position.companyId } },
        create: { userId, companyId: position.companyId, status: "EN_PORTEFEUILLE" },
        update: {},
      });
    }
    if (owned.companyId && owned.companyId !== position.companyId) {
      const remainingPositions = await prisma.portfolioPosition.count({
        where: { userId, companyId: owned.companyId },
      });
      if (remainingPositions === 0) {
        await prisma.userCompany.updateMany({
          where: {
            userId,
            companyId: owned.companyId,
            status: "EN_PORTEFEUILLE",
          },
          data: { status: "A_SURVEILLER" },
        });
      }
      revalidatePortfolio(owned.companyId);
    }
    revalidatePortfolio(position.companyId);
    return ok({ id: position.id });
  } catch {
    return fail("Impossible de mettre à jour la position.");
  }
}

export async function deletePosition(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const position = await prisma.portfolioPosition.findFirst({ where: { id, userId } });
    if (!position) return fail("Position introuvable.");
    await prisma.portfolioPosition.delete({ where: { id } });
    if (position.companyId) {
      const remainingPositions = await prisma.portfolioPosition.count({
        where: { userId, companyId: position.companyId },
      });
      if (remainingPositions === 0) {
        await prisma.userCompany.updateMany({
          where: {
            userId,
            companyId: position.companyId,
            status: "EN_PORTEFEUILLE",
          },
          data: { status: "A_SURVEILLER" },
        });
      }
    }
    revalidatePortfolio(position.companyId);
    return ok(null);
  } catch {
    return fail("Impossible de supprimer la position.");
  }
}

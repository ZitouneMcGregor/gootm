"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { watchlistItemSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getQuote } from "@/lib/quotes";
import { symbolsMatch } from "@/lib/symbols";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getVisibleCompany } from "@/lib/ownership";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return watchlistItemSchema.safeParse(raw);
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

function revalidateWatchlist(companyId?: string | null) {
  invalidate(TAG.watchlist, TAG.companies);
  revalidatePath("/watchlist");
  revalidatePath("/");
  if (companyId) revalidatePath(`/companies/${companyId}`);
}

export async function createWatchlistItem(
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
    // Cours au moment de l'ajout, pour afficher la variation « depuis l'ajout ».
    const quote = await getQuote(data.symbol);

    const item = await prisma.watchlistItem.create({
      data: {
        symbol: data.symbol,
        name: data.name,
        targetPrice: data.targetPrice,
        entryPriceLow: data.entryPriceLow,
        entryPriceHigh: data.entryPriceHigh,
        catalyst: data.catalyst,
        invalidation: data.invalidation,
        reviewAt: data.reviewAt,
        priority: data.priority,
        note: data.note,
        addedPrice: quote?.price ?? null,
        currency: quote?.currency ?? null,
        companyId,
        userId,
      },
    });

    // Une entreprise pas encore travaillée passe « À surveiller »
    // (dans MA fiche de recherche — suivie automatiquement si besoin).
    if (companyId) {
      const research = await prisma.userCompany.findUnique({
        where: { userId_companyId: { userId, companyId } },
      });
      if (!research || research.status === "A_DECOUVRIR") {
        await prisma.userCompany.upsert({
          where: { userId_companyId: { userId, companyId } },
          create: { userId, companyId, status: "A_SURVEILLER" },
          update: { status: "A_SURVEILLER" },
        });
        revalidatePath("/companies");
      }
    }

    revalidateWatchlist(companyId);
    return ok({ id: item.id });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return fail("Cette valeur est déjà dans la liste de suivi.", {
        symbol: "Symbole déjà suivi",
      });
    }
    return fail("Impossible d'ajouter à la liste de suivi.");
  }
}

export async function updateWatchlistItem(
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
    const owned = await prisma.watchlistItem.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!owned) return fail("Élément introuvable.");
    if (data.companyId && !(await getVisibleCompany(userId, data.companyId))) {
      return fail("Entreprise introuvable.");
    }
    const item = await prisma.watchlistItem.update({
      where: { id },
      data: {
        symbol: data.symbol,
        name: data.name,
        targetPrice: data.targetPrice ?? null,
        entryPriceLow: data.entryPriceLow ?? null,
        entryPriceHigh: data.entryPriceHigh ?? null,
        catalyst: data.catalyst ?? null,
        invalidation: data.invalidation ?? null,
        reviewAt: data.reviewAt ?? null,
        priority: data.priority,
        note: data.note ?? null,
        companyId: data.companyId ?? null,
      },
    });
    revalidateWatchlist(item.companyId);
    return ok({ id: item.id });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return fail("Cette valeur est déjà dans la liste de suivi.", {
        symbol: "Symbole déjà suivi",
      });
    }
    return fail("Impossible de mettre à jour l'élément.");
  }
}

export async function deleteWatchlistItem(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const item = await prisma.watchlistItem.findFirst({ where: { id, userId } });
    if (!item) return fail("Élément introuvable.");
    await prisma.watchlistItem.delete({ where: { id } });
    revalidateWatchlist(item.companyId);
    return ok(null);
  } catch {
    return fail("Impossible de retirer de la liste de suivi.");
  }
}

/** Ajout rapide depuis une fiche entreprise (bouton « Suivre »). */
export async function followCompany(companyId: string): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await getCurrentUserId();
    const company = await getVisibleCompany(userId, companyId);
    if (!company) return fail("Entreprise introuvable.");
    if (!company.ticker) return fail("Renseigne d'abord un ticker sur la fiche.");

    const symbol = company.ticker.toUpperCase();
    const existing = await prisma.watchlistItem.findFirst({ where: { userId, symbol } });
    if (existing) return fail("Cette valeur est déjà dans la liste de suivi.");

    const quote = await getQuote(symbol);
    const item = await prisma.watchlistItem.create({
      data: {
        symbol,
        name: company.name,
        addedPrice: quote?.price ?? null,
        currency: quote?.currency ?? null,
        companyId,
        userId,
      },
    });
    const research = await prisma.userCompany.findUnique({
      where: { userId_companyId: { userId, companyId } },
    });
    if (!research || research.status === "A_DECOUVRIR") {
      await prisma.userCompany.upsert({
        where: { userId_companyId: { userId, companyId } },
        create: { userId, companyId, status: "A_SURVEILLER" },
        update: { status: "A_SURVEILLER" },
      });
      revalidatePath("/companies");
    }
    revalidateWatchlist(companyId);
    return ok({ id: item.id });
  } catch {
    return fail("Impossible d'ajouter à la liste de suivi.");
  }
}

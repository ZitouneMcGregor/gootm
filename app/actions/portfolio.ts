"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { positionSchema } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { getQuote } from "@/lib/quotes";
import { symbolsMatch } from "@/lib/symbols";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return positionSchema.safeParse(raw);
}

/** Retrouve l'entreprise dont le ticker correspond au symbole ("AIR" ↔ "AIR.PA"). */
async function findCompanyBySymbol(symbol: string): Promise<string | undefined> {
  const companies = await prisma.company.findMany({
    where: { ticker: { not: null } },
    select: { id: true, ticker: true },
  });
  return (
    companies.find((c) => c.ticker?.toUpperCase() === symbol.toUpperCase()) ??
    companies.find((c) => symbolsMatch(c.ticker, symbol))
  )?.id;
}

function revalidatePortfolio(companyId?: string | null) {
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
    // Devise mémorisée à l'ajout (le cours reste récupéré en direct par la suite).
    const quote = await getQuote(data.symbol);
    const companyId = data.companyId ?? (await findCompanyBySymbol(data.symbol));

    const position = await prisma.portfolioPosition.create({
      data: {
        symbol: data.symbol,
        name: data.name,
        quantity: data.quantity,
        buyPrice: data.buyPrice,
        buyDate: data.buyDate,
        note: data.note,
        currency: quote?.currency ?? null,
        companyId,
      },
    });

    // Une entreprise dont on détient des titres passe « En portefeuille ».
    if (companyId) {
      await prisma.company.update({
        where: { id: companyId },
        data: { status: "EN_PORTEFEUILLE" },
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
    const quote = await getQuote(data.symbol);
    const position = await prisma.portfolioPosition.update({
      where: { id },
      data: {
        symbol: data.symbol,
        name: data.name,
        quantity: data.quantity,
        buyPrice: data.buyPrice,
        buyDate: data.buyDate ?? null,
        note: data.note ?? null,
        currency: quote?.currency ?? undefined,
        companyId: data.companyId ?? null,
      },
    });
    revalidatePortfolio(position.companyId);
    return ok({ id: position.id });
  } catch {
    return fail("Impossible de mettre à jour la position.");
  }
}

export async function deletePosition(id: string): Promise<ActionResult<null>> {
  try {
    const position = await prisma.portfolioPosition.delete({ where: { id } });
    revalidatePortfolio(position.companyId);
    return ok(null);
  } catch {
    return fail("Impossible de supprimer la position.");
  }
}

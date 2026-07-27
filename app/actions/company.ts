"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Company } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { companySchema, type CompanyInput } from "@/lib/validations";
import { ok, fail, zodFieldErrors, type ActionResult } from "@/lib/action-result";
import { addNodeToDefaultGraph, nextNodePosition } from "@/lib/graph-helpers";
import { getCurrentUserId } from "@/lib/auth";
import { invalidate, TAG } from "@/lib/cache";
import { getQuote } from "@/lib/quotes";
import { deleteObject } from "@/lib/storage";

function parseForm(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return companySchema.safeParse(raw);
}

/** Champs de recherche personnelle (fiche UserCompany). */
function researchData(data: CompanyInput) {
  return {
    status: data.status,
    conviction: data.conviction,
    businessOverview: data.businessOverview,
    productsAndServices: data.productsAndServices,
    mainCustomers: data.mainCustomers,
    mainSuppliers: data.mainSuppliers,
    competitors: data.competitors,
    competitiveAdvantage: data.competitiveAdvantage,
    reasonsToFollow: data.reasonsToFollow,
    openQuestions: data.openQuestions,
    investmentThesis: data.investmentThesis,
  };
}

/**
 * Surcharges personnelles : on ne stocke que ce qui diffère du catalogue
 * (NULL = suivre la valeur du catalogue).
 */
function overrides(data: CompanyInput, catalog: Company) {
  const diff = <T>(value: T | undefined, catalogValue: T | null) =>
    value !== undefined && value !== catalogValue ? value : null;
  return {
    customName: data.name !== catalog.name ? data.name : null,
    customCountry: diff(data.country, catalog.country),
    customSector: diff(data.sector, catalog.sector),
    customWebsite: diff(data.website, catalog.website),
    customDescription: diff(data.description, catalog.description),
    customPeaEligible: diff(data.peaEligible, catalog.peaEligible),
  };
}

/** Crée le nœud de graphe de l'utilisateur pour cette entreprise s'il n'existe pas. */
async function ensureCompanyGraphNode(userId: string, companyId: string, label: string) {
  const existing = await prisma.graphNode.findFirst({
    where: { userId, companyId },
    select: { id: true },
  });
  if (existing) return;
  const pos = await nextNodePosition(userId);
  const node = await prisma.graphNode.create({
    data: { label, type: "ENTREPRISE", companyId, positionX: pos.x, positionY: pos.y, userId },
  });
  await addNodeToDefaultGraph(userId, node.id, pos);
}

function revalidateCompanies(id?: string) {
  // Une entreprise touche à presque tout (recherche, graphe, notes liées…).
  invalidate(TAG.companies, TAG.notes, TAG.sources, TAG.risks, TAG.graph);
  revalidatePath("/companies");
  if (id) revalidatePath(`/companies/${id}`);
  revalidatePath("/graph");
  revalidatePath("/");
}

export async function createCompany(
  _prev: ActionResult<{ id: string }> | null,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return fail("Vérifie les champs du formulaire.", zodFieldErrors(parsed.error));
  }
  const data = parsed.data;
  const ticker = data.ticker?.toUpperCase();

  try {
    const userId = await getCurrentUserId();

    // 1. Dédoublonnage : l'entreprise existe-t-elle déjà (catalogue ou privée) ?
    const existing = ticker
      ? await prisma.company.findFirst({
          where: {
            ticker: { equals: ticker, mode: "insensitive" },
            OR: [{ userId: null }, { userId }],
          },
        })
      : null;

    if (existing) {
      // Déjà suivie → on renvoie simplement vers la fiche existante.
      const followed = await prisma.userCompany.findUnique({
        where: { userId_companyId: { userId, companyId: existing.id } },
      });
      if (followed) {
        revalidateCompanies(existing.id);
        return ok({ id: existing.id });
      }
      // Sinon on crée la fiche de recherche (les infos générales du catalogue priment).
      await prisma.userCompany.create({
        data: { userId, companyId: existing.id, ...researchData(data) },
      });
      await ensureCompanyGraphNode(userId, existing.id, existing.name);
      revalidateCompanies(existing.id);
      return ok({ id: existing.id });
    }

    // 2. Nouvelle entreprise : au catalogue commun si le ticker est vérifiable
    //    (cotation trouvée sur Yahoo Finance), sinon privée à l'utilisateur.
    const quote = ticker ? await getQuote(ticker) : null;
    const shared = !!quote;

    const company = await prisma.company.create({
      data: {
        name: data.name,
        ticker,
        country: data.country,
        peaEligible: data.peaEligible,
        sector: data.sector,
        website: data.website,
        description: data.description,
        userId: shared ? null : userId,
      },
    });
    await prisma.userCompany.create({
      data: { userId, companyId: company.id, ...researchData(data) },
    });
    await ensureCompanyGraphNode(userId, company.id, company.name);
    revalidateCompanies(company.id);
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
  const data = parsed.data;

  try {
    const userId = await getCurrentUserId();
    const company = await prisma.company.findFirst({
      where: { id, OR: [{ userId: null }, { userId }] },
    });
    if (!company) return fail("Entreprise introuvable.");

    const isMine = company.userId === userId;
    let custom: ReturnType<typeof overrides> | Record<string, never> = {};

    if (isMine) {
      // Entreprise privée : l'utilisateur en est propriétaire, on modifie
      // directement le catalogue (ticker compris).
      await prisma.company.update({
        where: { id },
        data: {
          name: data.name,
          ticker: data.ticker?.toUpperCase(),
          country: data.country ?? null,
          peaEligible: data.peaEligible ?? null,
          sector: data.sector ?? null,
          website: data.website ?? null,
          description: data.description ?? null,
        },
      });
    } else {
      // Entreprise du catalogue commun : on ne touche pas au catalogue, les
      // modifications deviennent des surcharges personnelles.
      custom = overrides(data, company);
    }

    await prisma.userCompany.upsert({
      where: { userId_companyId: { userId, companyId: id } },
      create: { userId, companyId: id, ...researchData(data), ...custom },
      update: { ...researchData(data), ...custom },
    });

    // Garde le libellé de MES nœuds de graphe synchronisé avec le nom affiché.
    const displayName =
      ("customName" in custom ? custom.customName : null) ?? (isMine ? data.name : company.name);
    await prisma.graphNode.updateMany({
      where: { companyId: id, userId },
      data: { label: displayName },
    });

    revalidateCompanies(id);
    return ok({ id });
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
    const userId = await getCurrentUserId();
    const company = await prisma.company.findFirst({
      where: { id, OR: [{ userId: null }, { userId }] },
      select: { id: true },
    });
    if (!company) return fail("Entreprise introuvable.");
    await prisma.userCompany.upsert({
      where: { userId_companyId: { userId, companyId: id } },
      create: { userId, companyId: id, [field]: value },
      update: { [field]: value },
    });
    invalidate(TAG.companies);
    revalidatePath(`/companies/${id}`);
    return ok(null);
  } catch {
    return fail("Impossible d'enregistrer.");
  }
}

/**
 * Retire l'entreprise de l'univers de l'utilisateur.
 * - Privée à lui → suppression complète (catalogue privé inclus).
 * - Catalogue commun → on supprime uniquement SA recherche (fiche, risques,
 *   nœuds de graphe) ; l'entreprise reste disponible pour les autres.
 */
export async function deleteCompany(id: string): Promise<ActionResult<null>> {
  try {
    const userId = await getCurrentUserId();
    const company = await prisma.company.findFirst({
      where: { id, OR: [{ userId: null }, { userId }] },
      select: { id: true, userId: true },
    });
    if (!company) return fail("Entreprise introuvable.");

    const attachments = await prisma.attachment.findMany({
      where: { userId, companyId: id },
      select: { id: true, key: true },
    });

    if (company.userId === userId) {
      await prisma.company.delete({ where: { id } });
    } else {
      await prisma.$transaction([
        prisma.userCompany.deleteMany({ where: { userId, companyId: id } }),
        prisma.risk.deleteMany({ where: { userId, companyId: id } }),
        prisma.graphNode.deleteMany({ where: { userId, companyId: id } }),
      ]);
    }
    if (attachments.length) {
      await prisma.attachment.deleteMany({
        where: { userId, id: { in: attachments.map((attachment) => attachment.id) } },
      });
      await Promise.allSettled(attachments.map((attachment) => deleteObject(attachment.key)));
      invalidate(TAG.storage);
    }
    revalidateCompanies();
  } catch {
    return fail("Impossible de supprimer l'entreprise.");
  }
  redirect("/companies");
}

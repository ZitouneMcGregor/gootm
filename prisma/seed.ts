import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  console.log("Nettoyage des données existantes…");
  await prisma.researchGraphNode.deleteMany();
  await prisma.researchGraph.deleteMany();
  await prisma.relation.deleteMany();
  await prisma.graphNode.deleteMany();
  await prisma.risk.deleteMany();
  await prisma.source.deleteMany();
  await prisma.note.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.theme.deleteMany();
  await prisma.userCompany.deleteMany();
  await prisma.company.deleteMany();

  // Utilisateur par défaut (application mono-utilisateur pour l'instant).
  const { id: userId } = await prisma.user.upsert({
    where: { id: "default-user" },
    update: {},
    create: { id: "default-user", email: "me@gootm.local", name: "Moi" },
  });

  console.log("Création des entreprises…");
  // Les entreprises du seed ont toutes un ticker coté → catalogue commun
  // (userId: null). La recherche personnelle va dans UserCompany plus bas.
  const nvidia = await prisma.company.create({
    data: {
      name: "NVIDIA",
      ticker: "NVDA",
      country: "États-Unis",
      sector: "Semi-conducteurs",
      website: "https://www.nvidia.com",
      description: "Concepteur de GPU et de plateformes de calcul accéléré pour l'IA.",
    },
  });
  await prisma.userCompany.create({
    data: {
      userId,
      companyId: nvidia.id,
      status: "THESE_COMPLETE",
      conviction: "FORTE",
      businessOverview:
        "NVIDIA conçoit des **GPU** et des plateformes de calcul accéléré. La division Data Center est devenue le principal moteur de croissance, portée par l'entraînement et l'inférence des modèles d'IA.",
      productsAndServices:
        "- GPU data center (H100, B200)\n- Plateforme logicielle **CUDA**\n- Réseau (acquisition Mellanox)\n- Systèmes DGX",
      mainCustomers:
        "Hyperscalers (Microsoft, Amazon, Google, Meta), fournisseurs cloud, laboratoires d'IA.",
      mainSuppliers: "TSMC (fabrication), SK Hynix / Micron (HBM), ASML en amont de la chaîne.",
      competitors: "AMD, Intel, accélérateurs internes des hyperscalers (TPU, Trainium).",
      competitiveAdvantage:
        "L'écosystème **CUDA** crée un fort effet de verrouillage. Avance sur l'intégration matériel + logiciel + réseau.",
      reasonsToFollow:
        "Position centrale dans la vague d'investissement en IA ; visibilité sur la demande data center.",
      openQuestions:
        "- Durabilité des marges face à la concurrence ?\n- Part des puces internes des hyperscalers à moyen terme ?",
      investmentThesis:
        "# Thèse d'investissement\n\n## Pourquoi cette entreprise est intéressante\nNVIDIA capte une part majeure de la valeur créée par l'infrastructure d'IA.\n\n## Pourquoi maintenant\nLe cycle d'investissement des data centers en est encore à ses débuts.\n\n## Ce que le marché pourrait sous-estimer\nLa profondeur du fossé logiciel (CUDA) et l'inertie des écosystèmes.\n\n## Avantages concurrentiels\nÉcosystème logiciel, intégration verticale, cadence d'innovation.\n\n## Catalyseurs\nNouvelles générations de GPU, expansion de l'inférence.\n\n## Éléments qui invalideraient la thèse\nAdoption massive d'accélérateurs internes, ralentissement du capex IA.\n",
    },
  });

  const asml = await prisma.company.create({
    data: {
      name: "ASML",
      ticker: "ASML",
      country: "Pays-Bas",
      sector: "Équipements semi-conducteurs",
      website: "https://www.asml.com",
      description: "Fournisseur exclusif des machines de lithographie EUV.",
    },
  });
  await prisma.userCompany.create({
    data: {
      userId,
      companyId: asml.id,
      status: "EN_RECHERCHE",
      conviction: "FORTE",
      businessOverview:
        "ASML est le seul fournisseur de machines de lithographie **EUV**, indispensables à la fabrication des puces les plus avancées.",
      productsAndServices:
        "- Systèmes de lithographie EUV et DUV\n- Services et pièces\n- Metrology",
      mainCustomers: "TSMC, Samsung, Intel.",
      competitors: "Nikon, Canon (uniquement sur segments DUV plus anciens).",
      competitiveAdvantage: "Monopole de fait sur l'EUV ; barrière technologique extrême.",
      reasonsToFollow: "Goulot d'étranglement structurel de toute la chaîne des semi-conducteurs.",
    },
  });

  const microsoft = await prisma.company.create({
    data: {
      name: "Microsoft",
      ticker: "MSFT",
      country: "États-Unis",
      sector: "Logiciel & Cloud",
      website: "https://www.microsoft.com",
      description: "Éditeur logiciel et hyperscaler (Azure), acteur majeur de l'IA.",
    },
  });
  await prisma.userCompany.create({
    data: {
      userId,
      companyId: microsoft.id,
      status: "A_SURVEILLER",
      conviction: "MOYENNE",
      businessOverview:
        "Microsoft combine logiciels, cloud Azure et une position avancée dans l'IA via son partenariat avec OpenAI.",
      mainSuppliers: "NVIDIA (GPU), fabricants de serveurs.",
      reasonsToFollow:
        "Gros acheteur de capacité de calcul IA ; monétisation de l'IA dans ses produits.",
    },
  });

  const schneider = await prisma.company.create({
    data: {
      name: "Schneider Electric",
      ticker: "SU",
      country: "France",
      sector: "Équipements électriques",
      website: "https://www.se.com",
      description: "Gestion de l'énergie et automatismes, exposé aux data centers.",
    },
  });
  await prisma.userCompany.create({
    data: {
      userId,
      companyId: schneider.id,
      status: "EN_RECHERCHE",
      conviction: "MOYENNE",
      businessOverview:
        "Schneider fournit équipements et logiciels de gestion de l'énergie, avec une exposition croissante à l'électrification des data centers.",
      reasonsToFollow: "Bénéficiaire de la hausse de la demande électrique liée aux data centers.",
    },
  });

  const vertiv = await prisma.company.create({
    data: {
      name: "Vertiv",
      ticker: "VRT",
      country: "États-Unis",
      sector: "Infrastructure data center",
      website: "https://www.vertiv.com",
      description: "Solutions d'alimentation et de refroidissement pour data centers.",
    },
  });
  await prisma.userCompany.create({
    data: {
      userId,
      companyId: vertiv.id,
      status: "EN_RECHERCHE",
      conviction: "MOYENNE",
      businessOverview:
        "Vertiv conçoit des systèmes d'alimentation et de **refroidissement** critiques pour les data centers, dont le refroidissement liquide.",
      reasonsToFollow: "Exposition directe à la densification thermique des racks IA.",
    },
  });

  console.log("Création des thèmes…");
  const themeData = [
    {
      name: "Intelligence artificielle",
      status: "ACTIF" as const,
      description: "La vague d'investissement dans l'infrastructure et les applications d'IA.",
      mainHypothesis:
        "L'IA générative déclenche un cycle d'investissement pluriannuel dans le calcul et l'infrastructure.",
      whyItMatters: "Réallocation massive de capex vers le calcul accéléré.",
      beneficiaries: "NVIDIA, fournisseurs d'infrastructure, hyperscalers.",
      bottlenecks: "Capacité de fabrication avancée, énergie, refroidissement.",
    },
    {
      name: "Centres de données",
      status: "ACTIF" as const,
      description: "La construction accélérée de data centers pour absorber la demande de calcul.",
      mainHypothesis:
        "La croissance de l'IA rend les data centers structurellement contraints en énergie et en refroidissement.",
      whyItMatters: "Le maillon physique de la chaîne de valeur de l'IA.",
      bottlenecks: "Raccordement au réseau électrique, dissipation thermique.",
    },
    {
      name: "Réseau électrique",
      status: "EN_RECHERCHE" as const,
      description: "La modernisation et l'extension du réseau face à la nouvelle demande.",
      mainHypothesis:
        "La demande électrique des data centers et de l'électrification tend le réseau et favorise ses équipementiers.",
      whyItMatters: "Contrainte amont sur toute la croissance des data centers.",
    },
    {
      name: "Refroidissement des centres de données",
      status: "IDEE" as const,
      description: "Le passage au refroidissement liquide sous l'effet de la densité des racks IA.",
      mainHypothesis:
        "La densité thermique des GPU impose une transition vers le refroidissement liquide.",
    },
  ];
  const themes: Record<string, { id: string }> = {};
  for (const t of themeData) {
    const created = await prisma.theme.create({
      data: { ...t, slug: slugify(t.name), userId },
    });
    themes[t.name] = created;
  }

  console.log("Création des nœuds de graphe…");
  // Nœuds d'entreprises (positions cohérentes initiales)
  const companyNodes: Record<string, { id: string }> = {};
  const companyPos: Record<
    string,
    { c: { id: string; name: string; description: string | null }; x: number; y: number }
  > = {
    NVIDIA: { c: nvidia, x: 640, y: 240 },
    ASML: { c: asml, x: 920, y: 140 },
    Microsoft: { c: microsoft, x: 920, y: 340 },
    "Schneider Electric": { c: schneider, x: 140, y: 520 },
    Vertiv: { c: vertiv, x: 620, y: 460 },
  };
  for (const [name, { c, x, y }] of Object.entries(companyPos)) {
    const node = await prisma.graphNode.create({
      data: {
        label: c.name,
        type: "ENTREPRISE",
        companyId: c.id,
        description: c.description,
        positionX: x,
        positionY: y,
        userId,
      },
    });
    companyNodes[name] = node;
  }

  // Nœuds de thèmes
  const themeNodes: Record<string, { id: string }> = {};
  const themePos: Record<string, { x: number; y: number }> = {
    "Intelligence artificielle": { x: 400, y: 60 },
    "Centres de données": { x: 400, y: 300 },
    "Réseau électrique": { x: 140, y: 300 },
    "Refroidissement des centres de données": { x: 760, y: 60 },
  };
  for (const [name, theme] of Object.entries(themes)) {
    const p = themePos[name];
    const node = await prisma.graphNode.create({
      data: {
        label: name,
        type: "THEME",
        themeId: theme.id,
        positionX: p.x,
        positionY: p.y,
        userId,
      },
    });
    themeNodes[name] = node;
  }

  // Nœud libre : secteur Semi-conducteurs
  const semiNode = await prisma.graphNode.create({
    data: {
      label: "Semi-conducteurs",
      type: "SECTEUR",
      description: "Secteur de la conception et fabrication de puces.",
      positionX: 900,
      positionY: 20,
      userId,
    },
  });

  console.log("Création des relations…");
  const rel = (
    sourceId: string,
    targetId: string,
    type: string,
    strength: "DIRECTE" | "INDIRECTE" = "DIRECTE",
    description?: string
  ) =>
    prisma.relation.create({
      data: { sourceNodeId: sourceId, targetNodeId: targetId, type, strength, description, userId },
    });

  await rel(companyNodes.NVIDIA.id, themeNodes["Intelligence artificielle"].id, "BENEFICIE_DE");
  await rel(companyNodes.NVIDIA.id, semiNode.id, "APPARTIENT_AU_SECTEUR");
  await rel(
    companyNodes.ASML.id,
    companyNodes.NVIDIA.id,
    "FOURNIT",
    "INDIRECTE",
    "En amont de la chaîne de valeur des semi-conducteurs."
  );
  await rel(companyNodes.Microsoft.id, companyNodes.NVIDIA.id, "CLIENT_DE");
  await rel(themeNodes["Centres de données"].id, themeNodes["Réseau électrique"].id, "DEPEND_DE");
  await rel(companyNodes.Vertiv.id, themeNodes["Centres de données"].id, "EXPOSE_A");
  await rel(
    companyNodes["Schneider Electric"].id,
    themeNodes["Réseau électrique"].id,
    "BENEFICIE_DE"
  );
  await rel(
    themeNodes["Refroidissement des centres de données"].id,
    themeNodes["Intelligence artificielle"].id,
    "LIE_A"
  );
  await rel(companyNodes.Vertiv.id, companyNodes["Schneider Electric"].id, "CONCURRENT_DE");
  await rel(companyNodes.Microsoft.id, themeNodes["Intelligence artificielle"].id, "EXPOSE_A");

  console.log("Création des notes…");
  const tagIA = await prisma.tag.create({ data: { name: "IA", userId } });
  const tagInfra = await prisma.tag.create({ data: { name: "infrastructure", userId } });
  const tagSemi = await prisma.tag.create({ data: { name: "semi-conducteurs", userId } });
  const tagEnergie = await prisma.tag.create({ data: { name: "énergie", userId } });

  await prisma.note.create({
    data: {
      userId,
      title: "Thèse NVIDIA",
      type: "THESE",
      companyId: nvidia.id,
      tags: { connect: [{ id: tagIA.id }, { id: tagSemi.id }] },
      content:
        "# Thèse NVIDIA\n\nNVIDIA capte une part disproportionnée de la valeur de l'infrastructure d'IA grâce à **CUDA** et à son intégration verticale.\n\n## Points clés\n- Fossé logiciel difficile à combler\n- Demande data center encore en expansion\n\n## À surveiller\n- Accélérateurs internes des hyperscalers\n- Évolution des marges",
    },
  });

  await prisma.note.create({
    data: {
      userId,
      title: "Pourquoi les data centers deviennent un goulot électrique",
      type: "ANALYSE_SECTORIELLE",
      themeId: themes["Centres de données"].id,
      tags: { connect: [{ id: tagInfra.id }, { id: tagEnergie.id }] },
      content:
        "# Data centers & réseau électrique\n\nLa densité de puissance des racks IA fait exploser la demande électrique.\n\n- Raccordements réseau = délais longs\n- Avantage aux équipementiers électriques (Schneider, Vertiv)\n\n> Hypothèse : l'énergie devient la contrainte dominante avant le calcul.",
    },
  });

  await prisma.note.create({
    data: {
      userId,
      title: "ASML et la chaîne de valeur des semi-conducteurs",
      type: "LIBRE",
      companyId: asml.id,
      tags: { connect: [{ id: tagSemi.id }] },
      content:
        "# ASML\n\nMonopole de fait sur l'EUV. Point de passage obligé de toute la chaîne.\n\n- Clients : TSMC, Samsung, Intel\n- Risque : cyclicité et contrôle des exportations",
    },
  });

  await prisma.note.create({
    data: {
      userId,
      title: "Refroidissement liquide : hypothèse de recherche",
      type: "IDEE",
      themeId: themes["Refroidissement des centres de données"].id,
      tags: { connect: [{ id: tagInfra.id }] },
      content:
        "# Refroidissement liquide\n\n**Hypothèse** : la densité thermique des GPU rend le refroidissement liquide incontournable.\n\nQui en bénéficie ? Vertiv, équipementiers spécialisés.",
    },
  });

  console.log("Création des sources (exemples)…");
  await prisma.source.create({
    data: {
      userId,
      title: "[Exemple] Rapport annuel NVIDIA",
      url: "https://www.nvidia.com",
      type: "RAPPORT_ANNUEL",
      author: "NVIDIA",
      confidence: "FORTE",
      comment: "Source de démonstration — à remplacer par le vrai document.",
      companyId: nvidia.id,
    },
  });
  await prisma.source.create({
    data: {
      userId,
      title: "[Exemple] Note sectorielle data centers",
      type: "RAPPORT_SECTORIEL",
      confidence: "MOYENNE",
      comment: "Exemple de source liée à un thème.",
      themeId: themes["Centres de données"].id,
    },
  });

  console.log("Création des risques…");
  await prisma.risk.create({
    data: {
      userId,
      title: "Concurrence des accélérateurs internes",
      description: "Les hyperscalers développent leurs propres puces (TPU, Trainium, Maia).",
      probability: "MOYEN",
      impact: "FORT",
      watchIndicators: "Part des puces internes dans le mix, annonces des hyperscalers.",
      status: "ACTIF",
      companyId: nvidia.id,
    },
  });
  await prisma.risk.create({
    data: {
      userId,
      title: "Cyclicité du capex IA",
      description: "Un ralentissement des investissements data center pèserait sur la demande.",
      probability: "FAIBLE",
      impact: "FORT",
      watchIndicators: "Guidance capex des hyperscalers.",
      status: "ACTIF",
      companyId: nvidia.id,
    },
  });

  const seededNodes = await prisma.graphNode.findMany({
    select: { id: true, positionX: true, positionY: true },
  });
  await prisma.researchGraph.create({
    data: {
      id: "default-graph",
      name: "Vue complète",
      isDefault: true,
      userId,
      nodes: {
        create: seededNodes.map((node) => ({
          nodeId: node.id,
          positionX: node.positionX,
          positionY: node.positionY,
        })),
      },
    },
  });

  console.log("Seed terminé ✔");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

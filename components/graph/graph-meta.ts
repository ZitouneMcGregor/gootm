import {
  Building2,
  Layers,
  Boxes,
  TrendingUp,
  Users,
  FileText,
  SquareDashed,
  type LucideIcon,
} from "lucide-react";

export interface NodeKindMeta {
  icon: LucideIcon;
  color: string; // couleur d'accent discrète (barre + icône)
}

export const NODE_KIND_META: Record<string, NodeKindMeta> = {
  ENTREPRISE: { icon: Building2, color: "#5b8db8" },
  THEME: { icon: Layers, color: "#8a7fb0" },
  SECTEUR: { icon: Boxes, color: "#6f9e8e" },
  TENDANCE: { icon: TrendingUp, color: "#b59a5f" },
  ORGANISATION: { icon: Users, color: "#a0a7b4" },
  SOURCE: { icon: FileText, color: "#7f9bb0" },
  BLOC: { icon: SquareDashed, color: "#7d8ca3" },
};

export const NODE_KINDS = Object.keys(NODE_KIND_META);

// ---------------------------------------------------------------------------
// Familles de relations — code couleur sobre et cohérent
// ---------------------------------------------------------------------------
export interface RelFamily {
  id: string;
  label: string;
  color: string; // trait au repos
  bright: string; // trait mis en évidence (sélection)
  types: string[];
}

export const REL_FAMILIES: RelFamily[] = [
  {
    id: "supply",
    label: "Chaîne de valeur",
    color: "#5b8db8",
    bright: "#93bede",
    types: ["FOURNIT", "CLIENT_DE"],
  },
  {
    id: "competition",
    label: "Concurrence",
    color: "#b5695f",
    bright: "#dc9c92",
    types: ["CONCURRENT_DE"],
  },
  {
    id: "partnership",
    label: "Partenariat",
    color: "#5f9e7f",
    bright: "#92c7ab",
    types: ["PARTENAIRE_DE"],
  },
  {
    id: "exposure",
    label: "Exposition",
    color: "#b3985a",
    bright: "#d9c491",
    types: ["BENEFICIE_DE", "EXPOSE_A", "DEPEND_DE"],
  },
  {
    id: "context",
    label: "Contexte",
    color: "#6e7a8c",
    bright: "#a5b1c2",
    types: ["APPARTIENT_AU_SECTEUR", "MENTIONNE_DANS", "LIE_A"],
  },
];

export const REL_FAMILY_BY_TYPE: Record<string, RelFamily> = Object.fromEntries(
  REL_FAMILIES.flatMap((f) => f.types.map((t) => [t, f]))
);

export function relFamilyOf(type: string): RelFamily {
  return REL_FAMILY_BY_TYPE[type] ?? REL_FAMILIES[REL_FAMILIES.length - 1];
}

// ---------------------------------------------------------------------------
// Vues prédéfinies du graphe — une par famille de relation + vue complète
// ---------------------------------------------------------------------------
export interface GraphView {
  id: string;
  label: string;
  color: string | null;
  types: string[] | null; // null = toutes les relations
}

export const GRAPH_VIEWS: GraphView[] = [
  { id: "all", label: "Vue complète", color: null, types: null },
  ...REL_FAMILIES.map((f) => ({ id: f.id, label: f.label, color: f.color, types: f.types })),
];

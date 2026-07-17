import type { NoteType } from "@prisma/client";

export type NoteTemplateId =
  | "blank"
  | "quick-capture"
  | "investment-thesis"
  | "source-brief"
  | "earnings-review"
  | "industry-map"
  | "open-question";

export interface NoteTemplate {
  id: NoteTemplateId;
  title: string;
  description: string;
  type: NoteType;
  content: string;
  accent: "neutral" | "blue" | "green" | "amber" | "violet";
}

/**
 * Modèles volontairement courts : ils guident la réflexion sans transformer
 * chaque note en formulaire administratif.
 */
export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: "blank",
    title: "Page blanche",
    description: "Commencer librement, sans structure imposée.",
    type: "LIBRE",
    content: "",
    accent: "neutral",
  },
  {
    id: "quick-capture",
    title: "Capture rapide",
    description: "Consigner une idée avant de perdre le fil.",
    type: "IDEE",
    accent: "blue",
    content: `## Ce que je viens d'apprendre


## Pourquoi c'est important


## À vérifier

- [ ] Trouver la source primaire
- [ ] Relier cette idée à une entreprise ou un thème
`,
  },
  {
    id: "investment-thesis",
    title: "Thèse d'investissement",
    description: "Construire une décision falsifiable, pas une simple histoire.",
    type: "THESE",
    accent: "green",
    content: `## Thèse en une phrase


## Pourquoi maintenant


## Ce que le marché sous-estime


## Moteurs et catalyseurs

- 

## Avantage concurrentiel


## Risques et scénario adverse

- 

## Ce qui invaliderait la thèse

- [ ] 

## Questions encore ouvertes

- [ ] 
`,
  },
  {
    id: "source-brief",
    title: "Lecture d'une source",
    description: "Séparer les faits, l'interprétation et les implications.",
    type: "RESUME_SOURCE",
    accent: "violet",
    content: `## À retenir en 30 secondes


## Faits vérifiables

- 

## Mon interprétation


## Impact sur la recherche


## Citations ou chiffres à conserver

> 

## Points à recouper

- [ ] 
`,
  },
  {
    id: "earnings-review",
    title: "Résultats trimestriels",
    description: "Comparer attentes, résultats, guidance et réaction de la thèse.",
    type: "RESULTAT_TRIMESTRIEL",
    accent: "amber",
    content: `## Verdict rapide


## Résultats vs attentes

| Indicateur | Attendu | Publié | Écart |
| --- | ---: | ---: | ---: |
| Chiffre d'affaires |  |  |  |
| Marge |  |  |  |

## Guidance


## Ce que dit le management


## Ce qui change dans la thèse


## Questions pour le prochain trimestre

- [ ] 
`,
  },
  {
    id: "industry-map",
    title: "Carte d'un écosystème",
    description: "Décomposer une chaîne de valeur, ses acteurs et ses dépendances.",
    type: "ANALYSE_SECTORIELLE",
    accent: "blue",
    content: `## Hypothèse de départ


## Chaîne de valeur

### Fournisseurs et intrants

- 

### Acteurs centraux

- 

### Clients et canaux de distribution

- 

## Concurrents et substituts

- 

## Goulots d'étranglement

- 

## Gagnants et perdants potentiels


## Relations à ajouter au graphe

- [ ] 

## Sources à trouver

- [ ] 
`,
  },
  {
    id: "open-question",
    title: "Question de recherche",
    description: "Faire avancer une inconnue avec une prochaine action claire.",
    type: "QUESTION",
    accent: "amber",
    content: `## Question


## Pourquoi la réponse compte


## Hypothèses

1. 
2. 

## Éléments déjà connus

- 

## Éléments contradictoires

- 

## Prochaine action

- [ ] 
`,
  },
];

export function getNoteTemplate(id: NoteTemplateId | undefined): NoteTemplate {
  return NOTE_TEMPLATES.find((template) => template.id === id) ?? NOTE_TEMPLATES[0];
}

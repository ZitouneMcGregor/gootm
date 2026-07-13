# gootm

`gootm` est un espace personnel de recherche sur les entreprises cotées et les tendances
économiques. C'est un outil local, mono-utilisateur, pensé pour **prendre des notes**, **créer des
fiches d'entreprises**, **organiser des thèmes de recherche**, **rédiger des thèses
d'investissement**, **enregistrer des sources** et **relier visuellement** entreprises, secteurs,
tendances, clients et fournisseurs dans un **graphe interactif**.

L'application n'est pas une plateforme financière : ni cours de Bourse, ni portefeuille, ni API
externe. Juste un outil de recherche sobre et agréable.

---

## Stack technique

- **Next.js 15** (App Router) + **React 19** + **TypeScript strict**
- **Tailwind CSS 4** pour l'interface (thème sombre sur mesure)
- **Lucide React** pour les icônes
- **React Flow** (`@xyflow/react`) pour le graphe de relations
- **Prisma ORM** + **SQLite** (fichier local) pour la persistance
- **Zod** pour la validation des formulaires et des Server Actions
- **react-markdown** + **remark-gfm** pour le rendu Markdown
- **ESLint** + **Prettier**

Aucun Docker, aucun Redis, aucune authentification, aucun service cloud.

---

## Prérequis

- **Node.js 18.18+** (recommandé : Node 20 ou 22)
- **npm**

---

## Installation

Depuis un dossier vide contenant le projet :

```bash
npm install
```

L'installation génère automatiquement le client Prisma (`postinstall`).

Le fichier `.env` fourni contient déjà :

```
DATABASE_URL="file:./dev.db"
```

---

## Initialisation de la base

Crée la base SQLite et applique les migrations :

```bash
npm run db:migrate
```

Charge le jeu de données de démonstration (entreprises, thèmes, notes, sources, risques, graphe) :

```bash
npm run db:seed
```

> Le seed **réinitialise** les tables avant d'insérer les données d'exemple.

---

## Lancement

En développement :

```bash
npm run dev
```

Puis ouvre <http://localhost:3000>.

En production :

```bash
npm run build
npm run start
```

---

## Prisma Studio

Pour inspecter et éditer les données directement :

```bash
npm run db:studio
```

---

## Base de données & sauvegarde

- **Emplacement du fichier SQLite** : `prisma/dev.db` (à la racine du projet).
  Le chemin exact est aussi affiché dans l'écran **Paramètres** de l'application.
- **Sauvegarde manuelle** : arrête l'application et copie simplement `prisma/dev.db`.
- **Sauvegarde datée automatique** :

  ```bash
  npm run db:backup
  ```

  Une copie horodatée est écrite dans le dossier `backups/`.

---

## Export JSON

Depuis l'écran **Paramètres**, le bouton _« Télécharger l'export JSON »_ récupère l'intégralité des
données (entreprises, thèmes, notes, tags, sources, risques, nœuds, relations) dans un seul fichier.

L'endpoint correspondant est `GET /api/export`.

> L'import JSON n'est volontairement pas implémenté dans cette première version.

---

## Structure du projet

```
gootm/
├── app/
│   ├── page.tsx              # Vue d'ensemble
│   ├── graph/                # Graphe de relations (React Flow)
│   ├── companies/            # Liste + fiche entreprise
│   ├── themes/               # Liste + fiche thème
│   ├── notes/                # Liste + éditeur de notes
│   ├── settings/             # Export & informations base
│   ├── api/export/           # Route handler d'export JSON
│   └── actions/              # Server Actions (CRUD)
├── components/
│   ├── layout/               # Sidebar, TopBar, recherche globale, shell
│   ├── graph/                # Canevas, nœuds, filtres, panneau, formulaires
│   ├── companies/            # Formulaires & vues entreprises
│   ├── themes/               # Formulaires & vues thèmes
│   ├── notes/                # Éditeur, listes, filtres
│   ├── sources/              # Formulaire & liste de sources
│   ├── shared/               # Composants transverses (badges, Markdown…)
│   └── ui/                   # Primitives (Button, Input, Dialog, Tabs…)
├── lib/
│   ├── prisma.ts             # Client Prisma
│   ├── queries.ts            # Requêtes de lecture
│   ├── validations.ts        # Schémas Zod
│   ├── labels.ts             # Libellés FR des enums
│   └── utils.ts              # Utilitaires (dates, slug…)
├── prisma/
│   ├── schema.prisma         # Modèle de données
│   ├── migrations/           # Migrations Prisma
│   └── seed.ts               # Données de démonstration
├── scripts/
│   └── backup-db.mjs         # Sauvegarde datée de la base
└── README.md
```

---

## Principales commandes npm

| Commande             | Description                                   |
| -------------------- | --------------------------------------------- |
| `npm run dev`        | Lance l'application en développement          |
| `npm run build`      | Génère le client Prisma puis compile l'app    |
| `npm run start`      | Lance l'application compilée                  |
| `npm run lint`       | Lance ESLint                                  |
| `npm run format`     | Formate les fichiers avec Prettier            |
| `npm run db:migrate` | Applique les migrations Prisma                |
| `npm run db:seed`    | Charge les données de démonstration           |
| `npm run db:studio`  | Ouvre Prisma Studio                           |
| `npm run db:backup`  | Crée une copie datée de la base SQLite        |

---

## Fonctionnalités

- **Vue d'ensemble** : reprise de recherche, thèmes actifs, entreprises suivies, notes récentes.
- **Graphe** : nœuds entreprises / thèmes / secteurs / tendances / organisations / sources,
  relations typées (directes ou indirectes), déplacement des nœuds **persisté**, filtres par type,
  voisins directs, recherche, panneau de détails, création et suppression de relations.
- **Entreprises** : liste filtrable/triable, fiche à onglets (Synthèse, Thèse, Risques, Relations,
  Sources, Notes) avec édition Markdown inline.
- **Thèmes** : liste et fiche à onglets, sections Markdown, relations, sources, notes.
- **Notes** : éditeur Markdown avec aperçu, **sauvegarde automatique**, tags, association à une
  entreprise / un thème, sources liées.
- **Recherche globale** (`Ctrl/Cmd + K`) sur entreprises, thèmes et contenu des notes.
- **Export JSON** et sauvegarde locale de la base.

### Raccourcis clavier

- `Ctrl/Cmd + K` — ouvrir la recherche globale
- `Ctrl/Cmd + N` — créer une nouvelle note
- `Ctrl/Cmd + S` — enregistrer la note active

---

## Limites volontaires de la V1

Ne sont **pas** inclus (par choix, pour rester simple) :

- authentification, comptes, multi-utilisateur ;
- récupération de cours, API boursière, portefeuille, alertes ;
- IA, résumé automatique, RAG, scraping ;
- import JSON, collaboration, commentaires, partage public ;
- application mobile / Electron, Docker, temps réel, files de messages.

L'objectif est un MVP personnel propre, sobre et directement utilisable.

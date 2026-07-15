# gootm

`gootm` est un espace personnel de recherche sur les entreprises cotées et les tendances
économiques. C'est un outil local, mono-utilisateur, pensé pour **prendre des notes**, **créer des
fiches d'entreprises**, **organiser des thèmes de recherche**, **rédiger des thèses
d'investissement**, **enregistrer des sources** et **relier visuellement** entreprises, secteurs,
tendances, clients et fournisseurs dans un **graphe interactif**.

L'application inclut aussi un **portefeuille** et une **liste de suivi** avec cours de Bourse en
direct (API publique Yahoo Finance, sans clé) : chaque fiche entreprise dont le ticker est
renseigné affiche automatiquement son cours et son graphique.

---

## Stack technique

- **Next.js 15** (App Router) + **React 19** + **TypeScript strict**
- **Tailwind CSS 4** pour l'interface (thème sombre sur mesure)
- **Lucide React** pour les icônes
- **React Flow** (`@xyflow/react`) pour le graphe de relations
- **Prisma ORM** + **Postgres** hébergé sur **Neon** (base cloud) pour la persistance
- **Zod** pour la validation des formulaires et des Server Actions
- **react-markdown** + **remark-gfm** pour le rendu Markdown
- **ESLint** + **Prettier**

Aucun Docker, aucun Redis, aucune authentification. La base est un Postgres cloud (Neon), les cours
proviennent de l'API publique Yahoo Finance.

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

Renseigne dans `.env` la chaîne de connexion de ta base Postgres (Neon) :

```
DATABASE_URL="postgresql://user:password@ep-xxx.eu-west-2.aws.neon.tech/neondb?sslmode=require"
```

> Créer un projet gratuit sur [neon.tech](https://neon.tech) prend deux minutes ; la chaîne de
> connexion est affichée dans le tableau de bord.

---

## Initialisation de la base

Applique les migrations sur la base configurée :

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

- **Hébergement** : Postgres géré par **Neon**. L'hôte et le nom de base sont affichés dans l'écran
  **Paramètres** de l'application (jamais les identifiants).
- **Sauvegardes automatiques** : Neon assure des sauvegardes et la restauration à un instant donné
  (_point-in-time restore_) depuis son tableau de bord.
- **Sauvegarde datée locale** (export JSON complet de toutes les tables) :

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
│   ├── portfolio/            # Portefeuille (positions, valeur, performance)
│   ├── watchlist/            # Liste de suivi (cours, objectifs)
│   ├── themes/               # Liste + fiche thème
│   ├── notes/                # Liste + éditeur de notes
│   ├── settings/             # Export & informations base
│   ├── api/export/           # Route handler d'export JSON
│   ├── api/quotes/           # Cours en direct (Yahoo Finance)
│   ├── api/history/          # Historique de cours (graphiques)
│   ├── api/ticker-search/    # Recherche de symboles (autocomplétion)
│   └── actions/              # Server Actions (CRUD)
├── components/
│   ├── layout/               # Sidebar, TopBar, recherche globale, shell
│   ├── graph/                # Canevas, nœuds, filtres, panneau, formulaires
│   ├── companies/            # Formulaires & vues entreprises (+ panneau Bourse)
│   ├── portfolio/            # Vue portefeuille, formulaire de position, encart marchés
│   ├── watchlist/            # Vue et formulaire de la liste de suivi
│   ├── themes/               # Formulaires & vues thèmes
│   ├── notes/                # Éditeur, listes, filtres
│   ├── sources/              # Formulaire & liste de sources
│   ├── shared/               # Composants transverses (badges, Markdown, graphique de cours…)
│   └── ui/                   # Primitives (Button, Input, Dialog, Tabs…)
├── lib/
│   ├── prisma.ts             # Client Prisma
│   ├── queries.ts            # Requêtes de lecture
│   ├── quotes.ts             # Accès Yahoo Finance (cours, historique, recherche) + cache
│   ├── validations.ts        # Schémas Zod
│   ├── labels.ts             # Libellés FR des enums
│   ├── format.ts             # Formatage montants / pourcentages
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
| `npm run db:backup`  | Écrit un export JSON daté dans `backups/`     |

---

## Fonctionnalités

- **Vue d'ensemble** : reprise de recherche, thèmes actifs, entreprises suivies, notes récentes.
- **Graphe** : nœuds entreprises / thèmes / secteurs / tendances / organisations / sources,
  relations typées (directes ou indirectes), déplacement des nœuds **persisté**, filtres par type,
  voisins directs, recherche, panneau de détails, création et suppression de relations.
- **Entreprises** : liste filtrable/triable, fiche à onglets (Synthèse, Thèse, Risques, Relations,
  Sources, Notes) avec édition Markdown inline. Si un ticker est renseigné, la fiche affiche
  automatiquement le **cours en direct**, la fourchette 52 semaines, un **graphique historique**
  (1 mois à max) et des raccourcis « Ajouter au portefeuille » / « Suivre ».
- **Portefeuille** : lignes avec quantité, PRU et date d'achat ; valeur, variation du jour,
  plus/moins-value latente et poids calculés en direct (conversion en euros pour les titres en
  devises). Liaison automatique avec la fiche entreprise quand le ticker correspond.
- **Liste de suivi** : cours en direct, variation du jour et depuis l'ajout, objectif de cours et
  potentiel. Ajout en un clic depuis une fiche entreprise (bouton « Suivre »).
- **Cours de Bourse** : API publique Yahoo Finance côté serveur (aucune clé requise), cache
  mémoire, autocomplétion des symboles dans tous les formulaires (recherche par nom possible).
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
- alertes de cours, ordres, historique de transactions, dividendes ;
- IA, résumé automatique, RAG, scraping ;
- import JSON, collaboration, commentaires, partage public ;
- application mobile / Electron, Docker, temps réel, files de messages.

L'objectif est un MVP personnel propre, sobre et directement utilisable.

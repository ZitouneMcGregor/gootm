# Gootm

Gootm est un espace de recherche d’investissement centré sur une idée simple : relier les faits
avant de prendre une décision. Une entreprise, ses fournisseurs, ses concurrents, ses risques, ses
sources et la thèse associée restent consultables dans un même système.

## Ce que l’application permet

- **Piloter la recherche** depuis un tableau de bord : priorités, questions ouvertes, signaux de
  risque, sources à consolider et prochaines actions.
- **Trouver instantanément** une société, une thèse, un fournisseur, une publication, un risque ou
  un nœud du graphe avec `Ctrl/Cmd + K`.
- **Construire une fiche entreprise** structurée autour de sa couverture de recherche, sa chaîne de
  valeur, sa thèse, ses invalidants, ses sources et ses notes. Le marché reste accessible dans un
  onglet dédié.
- **Écrire sans connaître Markdown** grâce à un éditeur visuel avec titres, listes, checklist,
  citations, liens et tableaux. Le Markdown demeure disponible comme format source portable.
- **Démarrer plus vite** avec des modèles : capture rapide, thèse d’investissement, lecture d’une
  source, résultats trimestriels, carte d’écosystème ou question de recherche.
- **Centraliser les preuves** dans une bibliothèque de sources filtrable, reliée aux entreprises,
  thèmes et notes, avec niveau de confiance et enseignement personnel.
- **Cartographier les dépendances** dans plusieurs graphes de recherche avec relations typées,
  vues chaîne de valeur, concurrence, partenariat et exposition.
- **Partager un graphe** via un lien non répertorié, en lecture seule et révocable. Le partage est un
  snapshot figé qui exclut les notes, les sources, le portefeuille et les identifiants internes.
- **Suivre les décisions** avec portefeuille, watchlist et données de marché.

L’interface est responsive, utilisable au clavier et disponible en français, anglais et allemand.

## Stack

- Next.js 15, React 19 et TypeScript strict
- Tailwind CSS 4 et Lucide
- Tiptap 3 pour l’édition visuelle et la conversion Markdown bidirectionnelle
- React Flow pour les graphes
- Prisma 6 et PostgreSQL/Neon
- Zod pour la validation des formulaires et Server Actions

Les données sont isolées par utilisateur dans le modèle. La version locale actuelle utilise un
profil par défaut ; elle ne propose pas encore d’écran de connexion.

## Installation

Prérequis : Node.js 20 ou 22 et npm.

```bash
npm install
```

Créer un fichier `.env` contenant la connexion PostgreSQL :

```dotenv
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
```

Appliquer les migrations, puis charger éventuellement les données de démonstration :

```bash
npm run db:migrate
npm run db:seed
```

> `db:seed` réinitialise les données avant d’insérer le jeu de démonstration.

## Développement

```bash
npm run dev
```

Gootm est ensuite disponible sur <http://localhost:3000>.

Vérification de production :

```bash
npm run lint
npm run build
```

## Commandes utiles

| Commande             | Usage                                    |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Lance le serveur de développement        |
| `npm run build`      | Génère Prisma et compile la production   |
| `npm run lint`       | Vérifie les règles de qualité            |
| `npm run format`     | Formate le projet                        |
| `npm run db:migrate` | Crée/applique les migrations en dev      |
| `npm run db:seed`    | Recharge les données de démonstration    |
| `npm run db:studio`  | Ouvre Prisma Studio                      |
| `npm run db:backup`  | Produit une sauvegarde JSON locale datée |

L’export JSON complet est également disponible depuis **Paramètres** ou via `GET /api/export`.

## Raccourcis

- `Ctrl/Cmd + K` : recherche universelle
- `Ctrl/Cmd + N` : ouvrir le choix d’un modèle de note
- `Ctrl/Cmd + S` : enregistrer immédiatement la note active

## Organisation

```text
app/                    Pages, API et Server Actions
components/dashboard/  Cockpit de recherche
components/companies/  Fiches entreprises et couverture
components/notes/      Éditeur, modèles et listes
components/sources/    Bibliothèque de preuves
components/graph/      Graphe privé et lecteur public
components/layout/     Navigation, recherche et shell responsive
lib/                    Requêtes, sécurité, vues fusionnées et validations
prisma/                 Schéma, migrations et seed
```

Le partage social reste volontairement limité aux graphes publiés explicitement. Les commentaires,
le suivi d’auteurs et les fils publics pourront venir ensuite sans fragiliser le cœur de recherche.

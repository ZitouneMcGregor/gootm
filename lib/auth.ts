import { prisma } from "./prisma";

// ---------------------------------------------------------------------------
// Utilisateur courant
// ---------------------------------------------------------------------------
// L'application est mono-utilisateur pour l'instant : il n'y a pas d'écran de
// connexion. On renvoie (ou crée à la volée) l'unique utilisateur.
//
// 👉 C'est LE point à remplacer quand on ajoutera la vraie authentification :
//    il suffira de lire l'utilisateur depuis la session (cookie / JWT / provider)
//    au lieu de renvoyer l'utilisateur par défaut. Tout le reste du code appelle
//    déjà `getCurrentUserId()` et filtre les données par cet identifiant.
// ---------------------------------------------------------------------------

const DEFAULT_USER = {
  id: "default-user",
  email: "me@gootm.local",
  name: "Moi",
} as const;

// Cache mémoire pour éviter une requête à chaque appel dans un même process.
let cachedUserId: string | null = null;

export async function getCurrentUserId(): Promise<string> {
  if (cachedUserId) return cachedUserId;

  // L'utilisateur par défaut est normalement créé par la migration ; on le
  // recrée si besoin (base réinitialisée, nouvel environnement…).
  const user = await prisma.user.upsert({
    where: { id: DEFAULT_USER.id },
    update: {},
    create: DEFAULT_USER,
  });

  cachedUserId = user.id;
  return user.id;
}

/** Utilisateur courant complet (id, email, name) — pour l'affichage du profil. */
export async function getCurrentUser() {
  const id = await getCurrentUserId();
  return prisma.user.findUnique({ where: { id } });
}

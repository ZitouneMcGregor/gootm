// Crée une copie datée du fichier SQLite dans backups/.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

const dbUrl = process.env.DATABASE_URL ?? "file:./dev.db";
const filePart = dbUrl.replace(/^file:/, "");
const dbPath = path.isAbsolute(filePart) ? filePart : path.join(root, "prisma", filePart);

if (!fs.existsSync(dbPath)) {
  console.error(`Base introuvable : ${dbPath}`);
  console.error("Lance d'abord `npm run db:migrate` pour créer la base.");
  process.exit(1);
}

const backupsDir = path.join(root, "backups");
fs.mkdirSync(backupsDir, { recursive: true });

const now = new Date();
const stamp = now
  .toISOString()
  .replace(/[:T]/g, "-")
  .replace(/\..+$/, "");
const dest = path.join(backupsDir, `gootm-${stamp}.db`);

fs.copyFileSync(dbPath, dest);
console.log(`Sauvegarde créée : ${dest}`);

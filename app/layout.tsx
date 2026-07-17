import type { Metadata } from "next";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import "flag-icons/css/flag-icons.min.css";
import { ToastProvider } from "@/components/ui/Toast";
import { AppShell } from "@/components/layout/AppShell";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";

export const metadata: Metadata = {
  title: {
    default: "Gootm",
    template: "%s · Gootm",
  },
  description:
    "Espace de recherche d'investissement pour relier entreprises, chaînes de valeur, sources et convictions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { document.documentElement.dataset.theme = localStorage.getItem("gootm-theme") === "light" ? "light" : "dark"; const language = localStorage.getItem("gootm-language"); if (["fr", "en", "de"].includes(language)) document.documentElement.lang = language; } catch { document.documentElement.dataset.theme = "dark"; }`,
          }}
        />
      </head>
      <body>
        <LanguageProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

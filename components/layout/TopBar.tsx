"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Plus, Building2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CompanyForm } from "@/components/companies/CompanyForm";
import { quickCreateNote } from "@/app/actions/note";

export function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const router = useRouter();
  const [companyOpen, setCompanyOpen] = React.useState(false);
  const [, startTransition] = React.useTransition();

  return (
    <header className="flex h-14 flex-shrink-0 items-center gap-3 border-b border-border bg-surface/40 px-4">
      <button
        onClick={onOpenSearch}
        className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-surface-2 px-3 text-sm text-text-faint transition-colors hover:border-border-strong sm:max-w-sm"
        aria-label="Ouvrir la recherche globale"
      >
        <Search size={15} aria-hidden="true" />
        <span className="truncate">Rechercher…</span>
        <kbd className="ml-auto hidden rounded border border-border px-1.5 py-0.5 text-[10px] sm:block">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCompanyOpen(true)}
          title="Créer une entreprise"
        >
          <Building2 size={15} />
          <span className="hidden md:inline">Entreprise</span>
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => startTransition(() => quickCreateNote())}
        >
          <Plus size={15} />
          <span className="hidden sm:inline">Nouvelle note</span>
        </Button>
      </div>

      <Dialog
        open={companyOpen}
        onClose={() => setCompanyOpen(false)}
        title="Nouvelle entreprise"
        description="Ajoute une entreprise à ta carte de recherche."
        className="max-w-2xl"
      >
        <CompanyForm
          onDone={(id) => {
            setCompanyOpen(false);
            router.push(`/companies/${id}`);
          }}
        />
      </Dialog>
    </header>
  );
}

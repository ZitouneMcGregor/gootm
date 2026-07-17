"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Building2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CompanyForm } from "@/components/companies/CompanyForm";
import { NewNoteButton } from "@/components/notes/NewNoteButton";
import { Logo } from "@/components/shared/Logo";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [companyOpen, setCompanyOpen] = React.useState(false);

  return (
    <header className="relative z-30 flex h-16 flex-shrink-0 items-center gap-3 border-b border-border/75 bg-surface/78 px-3 shadow-card backdrop-blur-xl sm:px-4">
      <Link
        href="/"
        aria-label="Gootm"
        className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl border border-accent/25 bg-accent-soft/70 text-accent shadow-card lg:hidden"
      >
        <Logo size={24} />
      </Link>
      <button
        onClick={onOpenSearch}
        className="group flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-border bg-bg/65 px-3 text-sm text-text-faint shadow-inner transition-[border-color,background-color,box-shadow] hover:border-accent/45 hover:bg-bg focus-visible:border-accent sm:max-w-lg"
        aria-label={t("openSearch")}
      >
        <Search
          size={16}
          className="flex-shrink-0 transition-colors group-hover:text-accent"
          aria-hidden="true"
        />
        <span className="hidden truncate sm:block">{t("search")}</span>
        <kbd className="ml-auto hidden rounded-md border border-border bg-surface/80 px-1.5 py-0.5 text-[10px] text-text-faint md:block">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex flex-shrink-0 items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCompanyOpen(true)}
          aria-label={t("createCompany")}
          title={t("createCompany")}
        >
          <Building2 size={15} aria-hidden="true" />
          <span className="hidden md:inline">{t("company")}</span>
        </Button>
        <NewNoteButton label={t("newNote")} listenForGlobalShortcut />
      </div>

      <Dialog
        open={companyOpen}
        onClose={() => setCompanyOpen(false)}
        title={t("newCompany")}
        description={t("newCompanyDescription")}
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

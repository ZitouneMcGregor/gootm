"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CompanyForm } from "./CompanyForm";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function NewCompanyButton({
  variant = "primary",
}: {
  variant?: "primary" | "secondary";
} = {}) {
  const router = useRouter();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      title: "Nouvelle entreprise",
      description: "Ajoute une entreprise à ta carte de recherche.",
    },
    en: { title: "New company", description: "Add a company to your research map." },
    de: {
      title: "Neues Unternehmen",
      description: "Füge deiner Recherchekarte ein Unternehmen hinzu.",
    },
  }[locale];
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant={variant} size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} /> {copy.title}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={copy.title}
        description={copy.description}
        className="max-w-2xl"
      >
        <CompanyForm
          onDone={(id) => {
            setOpen(false);
            router.push(`/companies/${id}`);
          }}
        />
      </Dialog>
    </>
  );
}

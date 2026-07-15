"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ThemeForm } from "./ThemeForm";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function NewThemeButton() {
  const router = useRouter();
  const { locale } = useLanguage();
  const copy = {
    fr: {
      title: "Nouveau thème",
      description: "Un thème regroupe une tendance ou un sujet de recherche.",
    },
    en: { title: "New theme", description: "A theme groups a research trend or topic." },
    de: {
      title: "Neues Thema",
      description: "Ein Thema bündelt einen Recherchetrend oder -gegenstand.",
    },
  }[locale];
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} /> {copy.title}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={copy.title}
        description={copy.description}
        className="max-w-xl"
      >
        <ThemeForm
          onDone={(id) => {
            setOpen(false);
            router.push(`/themes/${id}`);
          }}
        />
      </Dialog>
    </>
  );
}

"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { quickCreateNote } from "@/app/actions/note";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function NewNoteButton({
  companyId,
  themeId,
  label,
  variant = "primary",
}: {
  companyId?: string;
  themeId?: string;
  label?: string;
  variant?: "primary" | "secondary";
}) {
  const [pending, startTransition] = React.useTransition();
  const { locale } = useLanguage();
  const resolvedLabel = label ?? { fr: "Nouvelle note", en: "New note", de: "Neue Notiz" }[locale];
  return (
    <Button
      variant={variant}
      size="sm"
      disabled={pending}
      onClick={() => startTransition(() => quickCreateNote({ companyId, themeId }))}
    >
      <Plus size={14} /> {resolvedLabel}
    </Button>
  );
}

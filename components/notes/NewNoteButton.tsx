"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { quickCreateNote } from "@/app/actions/note";

export function NewNoteButton({
  companyId,
  themeId,
  label = "Nouvelle note",
  variant = "primary",
}: {
  companyId?: string;
  themeId?: string;
  label?: string;
  variant?: "primary" | "secondary";
}) {
  const [pending, startTransition] = React.useTransition();
  return (
    <Button
      variant={variant}
      size="sm"
      disabled={pending}
      onClick={() => startTransition(() => quickCreateNote({ companyId, themeId }))}
    >
      <Plus size={14} /> {label}
    </Button>
  );
}

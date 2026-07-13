"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ThemeForm } from "./ThemeForm";

export function NewThemeButton() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} /> Nouveau thème
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Nouveau thème"
        description="Un thème regroupe une tendance ou un sujet de recherche."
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

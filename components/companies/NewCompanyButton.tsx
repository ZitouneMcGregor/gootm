"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CompanyForm } from "./CompanyForm";

export function NewCompanyButton() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus size={15} /> Nouvelle entreprise
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Nouvelle entreprise"
        description="Ajoute une entreprise à ta carte de recherche."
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

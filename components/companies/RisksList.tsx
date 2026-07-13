"use client";

import * as React from "react";
import { Plus, Pencil, Trash2, ShieldAlert } from "lucide-react";
import type { Risk } from "@prisma/client";
import { deleteRisk } from "@/app/actions/risk";
import { RISK_LEVEL_LABELS } from "@/lib/labels";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { RiskStatusBadge } from "@/components/shared/Badges";
import { RiskForm } from "./RiskForm";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";

function levelTone(level: string) {
  if (level === "FORT") return "negative" as const;
  if (level === "MOYEN") return "accent" as const;
  return "neutral" as const;
}

export function RisksList({ risks, companyId }: { risks: Risk[]; companyId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<Risk | null>(null);
  const [toDelete, setToDelete] = React.useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus size={14} /> Ajouter un risque
        </Button>
      </div>

      {risks.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="Aucun risque enregistré"
          description="Structure les risques de ta thèse : probabilité, impact, indicateurs à surveiller."
          action={
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={14} /> Ajouter un risque
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {risks.map((r) => (
            <li key={r.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-medium text-text">{r.title}</h4>
                    <RiskStatusBadge status={r.status} />
                  </div>
                  {r.description && <p className="mt-1 text-sm text-text-muted">{r.description}</p>}
                </div>
                <div className="flex flex-shrink-0 gap-1">
                  <button
                    onClick={() => setEditing(r)}
                    className="rounded p-1 text-text-faint hover:text-text"
                    aria-label="Modifier le risque"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setToDelete(r.id)}
                    className="rounded p-1 text-text-faint hover:text-negative"
                    aria-label="Supprimer le risque"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <Badge tone={levelTone(r.probability)}>
                  Probabilité : {RISK_LEVEL_LABELS[r.probability]}
                </Badge>
                <Badge tone={levelTone(r.impact)}>Impact : {RISK_LEVEL_LABELS[r.impact]}</Badge>
              </div>
              {r.watchIndicators && (
                <p className="mt-2 text-xs text-text-faint">
                  <span className="font-medium text-text-muted">À surveiller : </span>
                  {r.watchIndicators}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} title="Nouveau risque" className="max-w-xl">
        <RiskForm companyId={companyId} onDone={() => setAdding(false)} />
      </Dialog>

      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Modifier le risque" className="max-w-xl">
        {editing && <RiskForm companyId={companyId} risk={editing} onDone={() => setEditing(null)} />}
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Supprimer le risque ?"
        onConfirm={async () => {
          if (!toDelete) return;
          const res = await deleteRisk(toDelete);
          if (res.ok) {
            toast("Risque supprimé.");
            router.refresh();
          } else {
            toast(res.error, "error");
          }
        }}
      />
    </div>
  );
}

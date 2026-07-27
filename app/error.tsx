"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Unhandled application error", error);
  }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center p-6">
      <section className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 text-center">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-negative/30 bg-negative-soft text-negative">
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-text">Impossible d’afficher cette page</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          Les données n’ont pas été modifiées. Réessaie, ou retourne au tableau de bord si le
          problème persiste.
        </p>
        {error.digest && <p className="mt-3 text-xs text-text-faint">Référence : {error.digest}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={reset}>
            <RefreshCw size={14} aria-hidden="true" /> Réessayer
          </Button>
          <Link
            href="/"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface-2 px-4 text-sm font-medium text-text hover:border-border-strong"
          >
            Tableau de bord
          </Link>
        </div>
      </section>
    </main>
  );
}

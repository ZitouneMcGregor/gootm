import * as React from "react";
import { LogoLoader } from "@/components/shared/LogoLoader";

/** Chargeur du graphe : logo seul, avec fond flouté en mode overlay. */
export function GraphLoader({
  label,
  overlay = false,
}: {
  label: React.ReactNode;
  progress?: number | null;
  overlay?: boolean;
}) {
  return <LogoLoader label={label} overlay={overlay} />;
}

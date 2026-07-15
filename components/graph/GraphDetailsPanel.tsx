"use client";

import * as React from "react";
import Link from "next/link";
import { X, ArrowRight, ArrowLeft, ExternalLink, Plus, Trash2, StickyNote } from "lucide-react";
import { NODE_KIND_META, relFamilyOf } from "./graph-meta";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { labelFor, nodeTypeLabels, relationTypeLabels } from "@/components/i18n/domainLabels";

export interface PanelNode {
  id: string;
  label: string;
  kind: string;
  description?: string | null;
  companyId?: string | null;
  themeId?: string | null;
  country?: string | null;
  peaEligible?: boolean | null;
}

export interface PanelRelation {
  id: string;
  type: string;
  direction: "out" | "in";
  otherId: string;
  otherLabel: string;
  otherKind: string;
}

export function GraphDetailsPanel({
  node,
  relations,
  onClose,
  onAddRelation,
  onDeleteNode,
  onSelectNode,
  onAddNote,
}: {
  node: PanelNode;
  relations: PanelRelation[];
  onClose: () => void;
  onAddRelation: () => void;
  onDeleteNode: () => void;
  onSelectNode: (id: string) => void;
  onAddNote: () => void;
}) {
  const { locale } = useLanguage();
  const copy = {
    fr: {
      countryMissing: "Pays à renseigner",
      close: "Fermer le panneau",
      directRelations: "Relations directes",
      noRelation: "Aucune relation.",
      openRecord: "Ouvrir la fiche",
      relation: "Relation",
      note: "Note",
      deleteNode: "Supprimer le nœud",
    },
    en: {
      countryMissing: "Country not set",
      close: "Close panel",
      directRelations: "Direct relationships",
      noRelation: "No relationships.",
      openRecord: "Open record",
      relation: "Relationship",
      note: "Note",
      deleteNode: "Delete node",
    },
    de: {
      countryMissing: "Land nicht angegeben",
      close: "Panel schließen",
      directRelations: "Direkte Beziehungen",
      noRelation: "Keine Beziehungen.",
      openRecord: "Eintrag öffnen",
      relation: "Beziehung",
      note: "Notiz",
      deleteNode: "Knoten löschen",
    },
  }[locale];
  const meta = NODE_KIND_META[node.kind] ?? NODE_KIND_META.TENDANCE;
  const Icon = meta.icon;
  const isEntity = !!(node.companyId || node.themeId);
  const href = node.companyId
    ? `/companies/${node.companyId}`
    : node.themeId
      ? `/themes/${node.themeId}`
      : null;

  return (
    <div className="flex h-full w-full flex-col bg-surface">
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md"
            style={{ background: `${meta.color}22`, color: meta.color }}
          >
            <Icon size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-medium text-text">{node.label}</h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-faint">
              <span>{labelFor(nodeTypeLabels, locale, node.kind)}</span>
              {node.kind === "ENTREPRISE" && (
                <>
                  <span>· {node.country ?? copy.countryMissing}</span>
                  {node.peaEligible === true && (
                    <span className="rounded bg-positive-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase text-positive">
                      PEA
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded p-1 text-text-faint hover:text-text"
          aria-label={copy.close}
        >
          <X size={16} />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {node.description && <p className="text-sm text-text-muted">{node.description}</p>}

        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-faint">
            {copy.directRelations} ({relations.length})
          </h4>
          {relations.length === 0 ? (
            <p className="text-sm text-text-faint">{copy.noRelation}</p>
          ) : (
            <ul className="space-y-1">
              {relations.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => onSelectNode(r.otherId)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-surface-2"
                  >
                    {r.direction === "out" ? (
                      <ArrowRight
                        size={13}
                        className="flex-shrink-0 text-text-faint"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowLeft
                        size={13}
                        className="flex-shrink-0 text-text-faint"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className="text-xs font-medium"
                      style={{ color: relFamilyOf(r.type).bright }}
                    >
                      {labelFor(relationTypeLabels, locale, r.type)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-text">{r.otherLabel}</span>
                    <span
                      className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                      style={{ background: (NODE_KIND_META[r.otherKind] ?? meta).color }}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-2 border-t border-border px-4 py-3">
        {href && (
          <Link href={href} className="block">
            <Button variant="secondary" size="sm" className={cn("w-full justify-center")}>
              <ExternalLink size={14} /> {copy.openRecord}
            </Button>
          </Link>
        )}
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 justify-center"
            onClick={onAddRelation}
          >
            <Plus size={14} /> {copy.relation}
          </Button>
          {isEntity && (
            <Button
              variant="secondary"
              size="sm"
              className="flex-1 justify-center"
              onClick={onAddNote}
            >
              <StickyNote size={14} /> {copy.note}
            </Button>
          )}
        </div>
        {!isEntity && (
          <Button
            variant="danger"
            size="sm"
            className="w-full justify-center"
            onClick={onDeleteNode}
          >
            <Trash2 size={14} /> {copy.deleteNode}
          </Button>
        )}
      </div>
    </div>
  );
}

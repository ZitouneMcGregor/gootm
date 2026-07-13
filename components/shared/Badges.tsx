import { Badge, type BadgeTone } from "@/components/ui/Badge";
import {
  COMPANY_STATUS_LABELS,
  COMPANY_STATUS_TONE,
  CONVICTION_LABELS,
  THEME_STATUS_LABELS,
  THEME_STATUS_TONE,
  NOTE_TYPE_LABELS,
  RISK_STATUS_LABELS,
} from "@/lib/labels";

export function CompanyStatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={(COMPANY_STATUS_TONE[status] ?? "neutral") as BadgeTone}>
      {COMPANY_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function ThemeStatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={(THEME_STATUS_TONE[status] ?? "neutral") as BadgeTone}>
      {THEME_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

const CONVICTION_TONE: Record<string, BadgeTone> = {
  NON_DEFINIE: "neutral",
  FAIBLE: "neutral",
  MOYENNE: "accent",
  FORTE: "positive",
};

export function ConvictionBadge({ conviction }: { conviction: string }) {
  if (conviction === "NON_DEFINIE") {
    return <span className="text-xs text-text-faint">—</span>;
  }
  return (
    <Badge tone={CONVICTION_TONE[conviction] ?? "neutral"}>
      {CONVICTION_LABELS[conviction] ?? conviction}
    </Badge>
  );
}

export function NoteTypeBadge({ type }: { type: string }) {
  return <Badge tone="neutral">{NOTE_TYPE_LABELS[type] ?? type}</Badge>;
}

export function RiskStatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={status === "RESOLU" ? "positive" : "accent"}>
      {RISK_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

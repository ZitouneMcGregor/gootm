import * as React from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "default" | "elevated" | "metric" | "flat" | "interactive";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const variantClasses: Record<CardVariant, string> = {
  default: "border-border bg-surface shadow-card",
  elevated: "border-border-strong/80 bg-surface shadow-elevated",
  metric: "border-border bg-surface-2/65 shadow-card",
  flat: "border-border/70 bg-surface/55",
  interactive:
    "border-border bg-surface shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-accent/45 hover:shadow-elevated motion-safe:hover:-translate-y-0.5",
};

export function Card({ className, variant = "default", ...props }: CardProps) {
  return (
    <div
      className={cn("rounded-xl border", variantClasses[variant], className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("border-b border-border/80 px-4 py-3.5", className)}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-4 py-4", className)} {...props} />;
}

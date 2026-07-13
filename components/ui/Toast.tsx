"use client";

import * as React from "react";
import { Check, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast doit être utilisé dans <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);

  const remove = React.useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => remove(id), 3200);
    },
    [remove]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-sm shadow-lg",
              "animate-[fadeIn_150ms_ease-out]",
              t.tone === "success" && "border-positive/40 bg-positive-soft text-positive",
              t.tone === "error" && "border-negative/40 bg-negative-soft text-negative",
              t.tone === "info" && "border-border-strong bg-surface text-text"
            )}
          >
            {t.tone === "success" && <Check size={15} aria-hidden="true" />}
            {t.tone === "error" && <AlertTriangle size={15} aria-hidden="true" />}
            <span>{t.message}</span>
            <button
              onClick={() => remove(t.id)}
              className="ml-1 opacity-60 hover:opacity-100"
              aria-label="Fermer"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

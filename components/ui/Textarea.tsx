import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "w-full min-h-24 rounded-md bg-surface-2 border border-border px-3 py-2 text-sm text-text",
        "placeholder:text-text-faint transition-colors duration-150 leading-relaxed",
        "hover:border-border-strong focus:border-accent focus-visible:outline-none resize-y",
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

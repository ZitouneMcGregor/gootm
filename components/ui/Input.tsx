import * as React from "react";
import { cn } from "@/lib/utils";

export const inputClasses = cn(
  "w-full h-9 rounded-md bg-surface-2 border border-border px-3 text-sm text-text",
  "placeholder:text-text-faint transition-colors duration-150",
  "hover:border-border-strong focus:border-accent focus-visible:outline-none"
);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return <input ref={ref} className={cn(inputClasses, className)} {...props} />;
  }
);
Input.displayName = "Input";

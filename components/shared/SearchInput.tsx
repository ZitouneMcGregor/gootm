"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { type LocalizedCopy, useLocalizedText } from "@/components/i18n/LocalizedText";

export function SearchInput({
  paramKey = "q",
  placeholder = "Rechercher…",
  localizedPlaceholder,
  className,
}: {
  paramKey?: string;
  placeholder?: string;
  localizedPlaceholder?: LocalizedCopy;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = React.useState(params.get(paramKey) ?? "");
  const translatedPlaceholder = useLocalizedText(
    localizedPlaceholder ?? { fr: placeholder, en: placeholder, de: placeholder }
  );

  React.useEffect(() => {
    const h = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(paramKey, value);
      else next.delete(paramKey);
      router.replace(`${pathname}?${next.toString()}`);
    }, 250);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative w-full sm:w-64">
      <Search
        size={15}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint"
        aria-hidden="true"
      />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={translatedPlaceholder}
        className={`pl-9 ${className ?? ""}`}
        aria-label={translatedPlaceholder}
      />
    </div>
  );
}

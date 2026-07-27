import { Logo } from "./Logo";

export function PageSkeleton({
  titleWidth = "w-52",
  rows = 5,
}: {
  titleWidth?: string;
  rows?: number;
}) {
  return (
    <div
      role="status"
      aria-label="Chargement de la page"
      className="mx-auto w-full max-w-[1500px] animate-pulse space-y-5 p-4 sm:p-6 lg:p-7"
    >
      <div className="flex items-center gap-3">
        <Logo size={30} className="text-text-faint" />
        <div className={`h-7 rounded-md bg-surface-2 ${titleWidth}`} />
      </div>
      <div className="h-24 rounded-lg border border-border bg-surface" />
      <div className="flex gap-2">
        <div className="h-9 w-28 rounded-lg bg-surface-2" />
        <div className="h-9 w-32 rounded-lg bg-surface-2" />
        <div className="h-9 w-24 rounded-lg bg-surface-2" />
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(0,1fr)_120px] gap-5 border-b border-border px-4 py-4 last:border-b-0"
          >
            <div className="space-y-2">
              <div className="h-4 w-2/5 rounded bg-surface-2" />
              <div className="h-3 w-3/4 rounded bg-surface-2" />
            </div>
            <div className="h-6 rounded bg-surface-2" />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  );
}

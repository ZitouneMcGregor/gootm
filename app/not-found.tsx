import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="text-sm font-medium text-text-faint">404</p>
      <h1 className="text-xl font-semibold text-text">Introuvable</h1>
      <p className="max-w-sm text-sm text-text-muted">
        Cette page ou cet élément n&apos;existe pas (ou plus).
      </p>
      <Link
        href="/"
        className="mt-2 inline-flex h-9 items-center rounded-md border border-border bg-surface-2 px-3.5 text-sm text-text hover:border-border-strong"
      >
        Retour à la vue d&apos;ensemble
      </Link>
    </div>
  );
}

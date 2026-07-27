"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body
        style={{
          minHeight: "100vh",
          margin: 0,
          display: "grid",
          placeItems: "center",
          background: "#080b12",
          color: "#f4f6fb",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main style={{ maxWidth: 520, padding: 32, textAlign: "center" }}>
          <h1 style={{ margin: 0, fontSize: 24 }}>Gootm n’a pas pu démarrer</h1>
          <p style={{ color: "#a7adbc", lineHeight: 1.6 }}>
            Une erreur inattendue a interrompu l’application. Les données existantes sont
            conservées.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 12,
              border: "1px solid #52627c",
              borderRadius: 8,
              padding: "10px 16px",
              background: "#4f72e8",
              color: "white",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}

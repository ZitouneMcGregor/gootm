// lib/symbols.ts — rapprochement de symboles boursiers (client et serveur).

/** Symbole sans suffixe de place : "AIR.PA" -> "AIR". */
export function baseSymbol(symbol: string): string {
  return symbol.toUpperCase().split(".")[0];
}

/**
 * Deux symboles désignent-ils la même valeur ? Correspondance exacte, ou même
 * base quand un seul des deux porte un suffixe de place ("AIR" ↔ "AIR.PA").
 */
export function symbolsMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const ua = a.toUpperCase();
  const ub = b.toUpperCase();
  if (ua === ub) return true;
  return baseSymbol(ua) === baseSymbol(ub) && (ua.includes(".") !== ub.includes("."));
}

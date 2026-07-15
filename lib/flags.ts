// Correspondance nom de pays (français ou anglais) → code ISO utilisé par flag-icons.
// Les clés sont volontairement sans accents : normalizeCountryName() les retire.
const COUNTRY_CODES: Record<string, string> = {
  france: "fr",
  "etats-unis": "us",
  "united states": "us",
  usa: "us",
  "royaume-uni": "gb",
  "united kingdom": "gb",
  uk: "gb",
  allemagne: "de",
  germany: "de",
  "pays-bas": "nl",
  netherlands: "nl",
  espagne: "es",
  spain: "es",
  italie: "it",
  italy: "it",
  belgique: "be",
  belgium: "be",
  suisse: "ch",
  switzerland: "ch",
  suede: "se",
  sweden: "se",
  irlande: "ie",
  ireland: "ie",
  "coree du sud": "kr",
  "south korea": "kr",
  taiwan: "tw",
  japon: "jp",
  japan: "jp",
  chine: "cn",
  china: "cn",
  "hong kong": "hk",
  canada: "ca",
  inde: "in",
  india: "in",
  bresil: "br",
  brazil: "br",
  ue: "eu",
  eu: "eu",
  "union europeenne": "eu",
  "european union": "eu",
  europe: "eu",
  danemark: "dk",
  denmark: "dk",
  finlande: "fi",
  finland: "fi",
  norvege: "no",
  norway: "no",
  singapour: "sg",
  singapore: "sg",
  australie: "au",
  australia: "au",
  israel: "il",
  luxembourg: "lu",
  autriche: "at",
  austria: "at",
  portugal: "pt",
};

function normalizeCountryName(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

/** Renvoie les codes ISO des pays, y compris quand la valeur stockée est déjà "FR". */
export function countryFlagCodes(country?: string | null): string[] {
  if (!country) return [];

  return country
    .split("/")
    .map((part) => {
      const normalized = normalizeCountryName(part);
      const mappedCode = COUNTRY_CODES[normalized];
      if (mappedCode) return mappedCode;
      if (/^[a-z]{2}$/.test(normalized)) return normalized;
      return "";
    })
    .filter(Boolean);
}

/**
 * Renvoie le(s) drapeau(x) emoji pour une valeur de pays éventuellement composée
 * ("États-Unis / France" → "🇺🇸🇫🇷"). Chaîne vide si aucun pays n'est reconnu.
 */
export function countryFlags(country?: string | null): string {
  return countryFlagCodes(country)
    .map((code) =>
      [...code.toUpperCase()]
        .map((letter) => String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 65))
        .join("")
    )
    .join("");
}

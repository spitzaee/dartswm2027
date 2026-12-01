/** Namenszusätze, die zum Nachnamen gehören (van Gerwen, de Zwaan, van der Velde …) */
const PARTICLES = new Set(["van", "de", "der", "den", "von", "da", "dos", "das", "di", "le", "la", "ten", "ter", "op"]);

/** Nachname inkl. Namenszusatz: "Michael van Gerwen" → "van Gerwen", "Luke Littler" → "Littler" */
export function lastName(full: string): string {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return full;
  for (let i = 1; i < parts.length - 1; i++) {
    if (PARTICLES.has(parts[i].toLowerCase())) return parts.slice(i).join(" ");
  }
  return parts[parts.length - 1];
}

/** Initialen für Avatare ohne Foto: Vorname + Nachname ("Michael van Gerwen" → "MG") */
export function initials(full: string): string {
  const parts = full.trim().split(/\s+/);
  const last = parts[parts.length - 1] ?? "";
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? last[0] : "")).toUpperCase();
}

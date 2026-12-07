/**
 * Versionslinje nederst i Profil, fx "1.0.0 · 01a252ae".
 * Den korte kode er OTA-opdateringens id, så man kan se, om den nyeste opdatering kører.
 */
export function versionLabel(appVersion: string | null | undefined, updateId: string | null, embedded: boolean): string {
  const version = appVersion || '?';
  if (embedded || !updateId) return version;
  return `${version} · ${updateId.slice(0, 8)}`;
}

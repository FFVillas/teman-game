/**
 * Fills `{placeholders}` in a dictionary string.
 *
 *     format(t.footer.rights, { year: 2026 })
 *     format(t.lobby.joined, { name: "Yonziii" })
 *
 * Placeholders rather than string concatenation, because word order differs
 * between languages: "You were removed from {lobby}" and "Anda dikeluarkan
 * dari {lobby}" put the name in the same place here, but a sentence glued
 * together with `+` can only ever come out in the order the first language
 * happened to use.
 *
 * A placeholder with no matching value is left as it is, so a mistake shows
 * up as a visible `{name}` on the screen instead of the word "undefined" —
 * easier to spot, and harmless if it ever reaches a player.
 */
export function format(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  );
}

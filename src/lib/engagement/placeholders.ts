// Unknown placeholders stay as typed, so a typo shows
export const fillPlaceholders = (
  text: string,
  values: Record<string, string | number>,
) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );

export const toParagraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

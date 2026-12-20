export const relationId = <T extends { id: number }>(value: number | T) =>
  typeof value === "number" ? value : value.id;

export const relationIds = <T extends { id: number }>(
  value: (number | T)[] | null | undefined,
) => (value ?? []).map(relationId);

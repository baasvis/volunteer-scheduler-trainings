import type { TrainingSection } from "@/lib/trainings/sections";

export type ListFilter = {
  location: number | null;
  section: TrainingSection | null;
};

export const listHref = ({ location, section }: ListFilter) => {
  const query = new URLSearchParams({
    ...(location ? { location: String(location) } : {}),
    ...(section ? { section } : {}),
  }).toString();

  return query ? `/skills?${query}` : "/skills";
};

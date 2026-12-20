import { HStack } from "styled-system/jsx";
import type { LocationTree } from "@/lib/engagement/skill-tree";
import { FilterChip } from "./filter-chip";
import { type ListFilter, listHref } from "./list-href";

type Props = {
  filter: ListFilter;
  locations: LocationTree[];
};

export const LocationFilter = ({ filter, locations }: Props) => {
  const chips = locations.filter((group) => group.location !== null);
  if (chips.length < 2) return null;

  return (
    <HStack
      as="nav"
      aria-label="Locations"
      gap="2"
      flexWrap="wrap"
      _print={{ display: "none" }}
    >
      <FilterChip
        href={listHref({ ...filter, location: null })}
        current={filter.location === null}
      >
        All locations
      </FilterChip>
      {chips.map((group) => (
        <FilterChip
          key={group.label}
          href={listHref({ ...filter, location: group.location })}
          current={filter.location === group.location}
        >
          {group.label}
        </FilterChip>
      ))}
    </HStack>
  );
};

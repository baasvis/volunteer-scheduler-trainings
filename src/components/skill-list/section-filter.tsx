import { css } from "styled-system/css";
import { HStack } from "styled-system/jsx";
import type { SectionTree } from "@/lib/engagement/skill-tree";
import { FilterChip } from "./filter-chip";
import { type ListFilter, listHref } from "./list-href";

type Props = {
  filter: ListFilter;
  sections: SectionTree[];
};

export const SectionFilter = ({ filter, sections }: Props) => {
  const chips = sections.filter((tree) => tree.section !== null);
  if (chips.length < 2) return null;

  return (
    <HStack
      as="nav"
      aria-label="Sections"
      gap="2"
      flexWrap="wrap"
      _print={{ display: "none" }}
    >
      <FilterChip
        href={listHref({ ...filter, section: null })}
        current={filter.section === null}
      >
        All
      </FilterChip>
      {chips.map((tree) => (
        <FilterChip
          key={tree.label}
          href={listHref({ ...filter, section: tree.section })}
          current={filter.section === tree.section}
        >
          {tree.label}
          <span className={css({ opacity: 0.75, fontWeight: "normal" })}>
            {tree.percent}%
          </span>
        </FilterChip>
      ))}
    </HStack>
  );
};

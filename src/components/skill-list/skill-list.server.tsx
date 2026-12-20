import { panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { ProgressBar } from "@/components/progress-bar";
import { unlockNote } from "@/lib/engagement/badges";
import { isSession } from "@/lib/engagement/sessions";
import {
  buildLocationTrees,
  buildSkillTree,
  type TreeEntry,
} from "@/lib/engagement/skill-tree";
import type { SkillSummary } from "@/lib/engagement/types";
import {
  getSkillProgress,
  getTrainingLocations,
  type SkillProgress,
} from "@/lib/services/get-volunteer-progress";
import { capitalise } from "@/lib/trainings/summary";
import { format } from "@/utils/tz-format";
import type { ListFilter } from "./list-href";
import { LocationFilter } from "./location-filter";
import { SectionFilter } from "./section-filter";
import { SectionGroup } from "./section-group";

type Props = {
  userId: number;
  filter: ListFilter;
};

export const SkillListServer = async ({ userId, filter }: Props) => {
  const [skills, locations] = await Promise.all([
    getSkillProgress(userId),
    getTrainingLocations(),
  ]);

  const entries: TreeEntry[] = [
    ...skills.earned.map((skill) => ({
      skill,
      state: "done" as const,
      note: null,
    })),
    ...skills.ready.map((ready) =>
      openEntry(ready.skill, "ready", tileNote(ready)),
    ),
    ...skills.locked.map((locked) =>
      openEntry(locked.skill, "locked", capitalise(unlockNote(locked))),
    ),
  ];
  const all = buildSkillTree(entries);
  const everyLocation = buildLocationTrees(entries, locations);
  const shown = buildLocationTrees(entries, locations, filter);
  // With one location picked, the chips count that location only
  const picked = everyLocation.find(
    (group) => group.location === filter.location,
  );
  const sections =
    filter.location && picked ? picked.tree.sections : all.sections;

  return (
    <VStack gap="6" alignItems="stretch">
      <div>
        <panda.h1 fontSize="xl" fontWeight="medium" marginBottom="2">
          Skills
        </panda.h1>
        <panda.p color="fg.muted">
          Every skill has a training, grouped by location and by the part of the
          work it is for. Open one to go through it step by step with your
          trainer, or to read it all.
        </panda.p>
      </div>
      {all.sections.length === 0 && (
        <panda.p color="fg.muted">No trainings have been added yet.</panda.p>
      )}
      {all.sections.length > 0 && (
        <>
          <Card padding="4">
            <panda.p fontWeight="semibold" marginBottom="2">
              You have done {all.done} of {all.total}{" "}
              {all.total === 1 ? "training" : "trainings"}
            </panda.p>
            <ProgressBar value={all.done} max={all.total} />
          </Card>
          <VStack gap="2" alignItems="stretch">
            <LocationFilter filter={filter} locations={everyLocation} />
            <SectionFilter filter={filter} sections={sections} />
          </VStack>
          {shown.length === 0 && (
            <panda.p color="fg.muted">
              No trainings in this section yet.
            </panda.p>
          )}
          {shown.map((group) => (
            <VStack key={group.label} gap="5" alignItems="stretch">
              <panda.h2
                fontSize="xl"
                fontWeight="semibold"
                paddingBottom="1"
                borderBottomWidth="1px"
                borderColor="border.default"
              >
                {group.label}
              </panda.h2>
              {group.tree.sections.map((sectionTree) => (
                <SectionGroup key={sectionTree.label} tree={sectionTree} />
              ))}
            </VStack>
          ))}
        </>
      )}
    </VStack>
  );
};

const openEntry = (
  skill: SkillSummary,
  state: "ready" | "locked",
  note: string,
) => {
  if (!skill.written) {
    return { skill, state: "soon" as const, note: "Not written yet" };
  }

  return { skill, state, note };
};

// Short versions of sessionNote, to fit on a tile
const tileNote = ({ skill, next }: SkillProgress["ready"][number]) => {
  if (!isSession(skill)) {
    return "Learn it on a shift";
  }

  if (!next) {
    return "No session planned yet";
  }

  return `Next session ${format(next.start, "d MMM")}`;
};

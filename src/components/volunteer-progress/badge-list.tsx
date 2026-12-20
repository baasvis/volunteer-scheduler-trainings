import { Grid, panda } from "styled-system/jsx";
import { MarkTile } from "@/components/marks/mark-tile";
import { SectionHeading } from "@/components/section-heading";
import type { VolunteerProgress } from "@/lib/services/get-volunteer-progress";

type Props = {
  skills: VolunteerProgress["skills"]["earned"];
  milestones: VolunteerProgress["milestones"];
};

export const BadgeList = ({ skills, milestones }: Props) => {
  const badgeCount = skills.length + milestones.earned.length;

  return (
    <section>
      <SectionHeading marginBottom="2">
        My badges{" "}
        {badgeCount > 0 && (
          <panda.span color="fg.muted">({badgeCount})</panda.span>
        )}
      </SectionHeading>
      <Grid gridTemplateColumns="repeat(auto-fill, minmax(7rem, 1fr))" gap="3">
        {skills.map((skill) => (
          <MarkTile
            key={`skill-${skill.id}`}
            mark={skill.badge}
            label={skill.title}
            href={`/skills/${skill.id}`}
          />
        ))}
        {milestones.earned.map((milestone) => (
          <MarkTile
            key={`milestone-${milestone.shifts}`}
            mark={milestone.badge}
            label={milestone.label}
          />
        ))}
        {milestones.next && (
          <MarkTile
            locked
            mark={milestones.next.badge}
            label={milestones.next.label}
            note={`${milestones.toNext} more ${milestones.toNext === 1 ? "shift" : "shifts"}`}
          />
        )}
      </Grid>
      {badgeCount === 0 && (
        <panda.p color="fg.muted" marginTop="2">
          Your first shift earns your first badge.
        </panda.p>
      )}
    </section>
  );
};

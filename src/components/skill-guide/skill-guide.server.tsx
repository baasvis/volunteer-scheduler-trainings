import Link from "next/link";
import { notFound } from "next/navigation";
import { css } from "styled-system/css";
import { HStack, panda, VStack } from "styled-system/jsx";
import { Mark } from "@/components/marks/mark";
import { MarkLabel } from "@/components/marks/mark-label";
import { SectionHeading } from "@/components/section-heading";
import { commentsOn } from "@/lib/notion";
import {
  getLearnerSignOff,
  type LearnerSignOff,
} from "@/lib/services/get-learner-sign-off";
import { getSkillGuide, type SkillGuide } from "@/lib/services/get-skill-guide";
import { getTrainers, type Trainer } from "@/lib/services/get-trainers";
import { trainingSummary } from "@/lib/trainings/summary";
import type { User } from "@/payload-types";
import { CommentBox } from "./comment-box";
import { FullTraining } from "./full-training";
import { LearnerSignOffCard } from "./learner-sign-off";
import { PrintButton } from "./print-button";
import { StepsTab } from "./steps-tab";
import { TrainingStatus } from "./training-status";
import { TrainingTabs } from "./training-tabs";

export type TrainingView = {
  tab: "steps" | "full";
  step?: number;
  learner?: number;
  trainer?: number;
};

type Props = {
  skillId: number;
  user: User;
  view: TrainingView;
};

export const SkillGuideServer = async ({ skillId, user, view }: Props) => {
  const [guide, signOff] = await Promise.all([
    getSkillGuide(skillId, user.id),
    getLearnerSignOff(user, skillId, view.learner),
  ]);

  if (!guide) {
    notFound();
  }

  const summary = trainingSummary(guide);
  const trainers =
    guide.earned || guide.steps.length === 0
      ? []
      : await getTrainers(guide.id, user.id);

  return (
    <VStack gap="5" alignItems="stretch">
      <HStack justifyContent="space-between" gap="4" flexWrap="wrap">
        <HStack gap="3">
          <Mark mark={guide.badge} size={56} />
          <panda.h1 fontSize="xl" fontWeight="medium">
            {guide.title}
          </panda.h1>
        </HStack>
        <Link href="/skills" className={css({ _print: { display: "none" } })}>
          All skills
        </Link>
      </HStack>

      {guide.goal && <panda.p>{guide.goal}</panda.p>}

      {summary && <panda.p color="fg.muted">{summary}</panda.p>}

      {isWritten(guide) && <TrainingStatus guide={guide} />}

      {guide.prerequisites.length > 0 && (
        <section>
          <SectionHeading marginBottom="2">Learn first</SectionHeading>
          <HStack gap="4" flexWrap="wrap">
            {guide.prerequisites.map((prerequisite) => (
              <MarkLabel
                key={prerequisite.id}
                mark={prerequisite.badge}
                label={prerequisite.title}
                href={`/skills/${prerequisite.id}`}
                size={28}
              />
            ))}
          </HStack>
        </section>
      )}

      <Training
        guide={guide}
        view={view}
        signOff={signOff}
        trainers={trainers}
      />

      {guide.notionPageId && commentsOn() && <CommentBox skillId={guide.id} />}
    </VStack>
  );
};

type TrainingProps = {
  guide: SkillGuide;
  view: TrainingView;
  signOff: LearnerSignOff | null;
  trainers: Trainer[];
};

const isWritten = (guide: SkillGuide) =>
  Boolean(guide.description) || guide.sections.length > 0;

const Training = ({ guide, view, signOff, trainers }: TrainingProps) => {
  if (!isWritten(guide)) {
    return (
      <panda.p color="fg.muted">This training is not written yet.</panda.p>
    );
  }

  if (guide.steps.length === 0) {
    return (
      <section>
        <HStack justifyContent="flex-end" marginBottom="3">
          <PrintButton />
        </HStack>
        <FullTraining guide={guide} />
      </section>
    );
  }

  return (
    <section>
      <TrainingTabs
        tab={view.tab}
        learner={view.learner}
        trainer={view.trainer}
      />
      {view.tab === "full" ? (
        <FullTraining guide={guide} />
      ) : (
        <VStack gap="3" alignItems="stretch">
          {signOff && signOff.learners.length > 0 && (
            <LearnerSignOffCard
              skillId={guide.id}
              steps={guide.steps}
              signOff={signOff}
              view={view}
            />
          )}
          <StepsTab
            guide={guide}
            selected={view.step}
            learner={view.learner}
            trainers={trainers}
            trainer={trainers.find(({ id }) => id === view.trainer)}
          />
        </VStack>
      )}
    </section>
  );
};

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Container } from "styled-system/jsx";
import { z } from "zod";
import { SkillGuide } from "@/components/skill-guide";
import { getUser } from "@/lib/services/get-user";

const idSchema = z.coerce.number().int().positive();

const viewSchema = z.object({
  tab: z.enum(["steps", "full"]).catch("steps"),
  step: z.coerce.number().int().min(0).optional().catch(undefined),
  learner: z.coerce.number().int().positive().optional().catch(undefined),
  trainer: z.coerce.number().int().positive().optional().catch(undefined),
});

export const metadata: Metadata = { title: "Skill" };

export default async function Page(props: PageProps<"/skills/[id]">) {
  const { user } = await getUser();

  if (!user) {
    redirect("/auth/sign-in");
  }

  const id = idSchema.safeParse((await props.params).id);

  if (!id.success) {
    notFound();
  }

  const { tab, step, learner, trainer } = viewSchema.parse(
    await props.searchParams,
  );

  return (
    <Container
      marginTop={{ base: 4, md: 10, xl: 20 }}
      marginBottom="8"
      width="full"
      maxWidth="3xl"
    >
      <SkillGuide
        skillId={id.data}
        user={user}
        view={
          tab === "full"
            ? { tab, learner, trainer }
            : { tab, step, learner, trainer }
        }
      />
    </Container>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "styled-system/jsx";
import { SkillList } from "@/components/skill-list";
import { getUser } from "@/lib/services/get-user";
import { isTrainingSection } from "@/lib/trainings/sections";

export const metadata: Metadata = {
  title: "Skills",
};

export default async function Page(props: PageProps<"/skills">) {
  const { user } = await getUser();
  const { location, section } = await props.searchParams;

  if (!user) {
    redirect("/auth/sign-in");
  }

  return (
    <Container
      marginTop={{ base: 4, md: 10, xl: 20 }}
      marginBottom="8"
      width="full"
    >
      <SkillList
        userId={user.id}
        filter={{
          location: /^\d+$/.test(String(location)) ? Number(location) : null,
          section: isTrainingSection(section) ? section : null,
        }}
      />
    </Container>
  );
}

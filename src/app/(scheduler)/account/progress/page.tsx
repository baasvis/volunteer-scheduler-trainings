import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "styled-system/jsx";
import { VolunteerProgress } from "@/components/volunteer-progress";
import { getUser } from "@/lib/services/get-user";

export const metadata: Metadata = {
  title: "My volunteering",
};

export default async function Page() {
  const { user } = await getUser();

  if (!user) {
    redirect("/auth/sign-in");
  }

  return (
    <Container
      marginTop={{ base: 4, md: 10, xl: 20 }}
      marginBottom="8"
      width="full"
    >
      <VolunteerProgress userId={user.id} />
    </Container>
  );
}

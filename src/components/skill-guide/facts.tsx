import { Grid, panda } from "styled-system/jsx";
import { Card } from "@/components/card";
import type { SkillGuide } from "@/lib/services/get-skill-guide";

export const Facts = ({ facts }: { facts: SkillGuide["facts"] }) => {
  if (!facts?.length) return null;

  return (
    <Card as="dl" paddingX="4">
      {facts.map((fact) => (
        <Grid
          key={fact.id ?? fact.label}
          gridTemplateColumns={{ base: "1fr", sm: "9rem 1fr" }}
          gap={{ base: "0.5", sm: "2" }}
          paddingY="2.5"
          fontSize="sm"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          _last={{ borderBottomWidth: "0" }}
        >
          <panda.dt fontWeight="semibold">{fact.label}</panda.dt>
          <panda.dd>{fact.value}</panda.dd>
        </Grid>
      ))}
    </Card>
  );
};

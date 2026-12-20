import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Box, panda, VStack } from "styled-system/jsx";
import { button } from "styled-system/recipes";
import { RegularStatusCard } from "@/components/volunteer-progress";
import { logCardView } from "@/lib/engagement/card-views";
import { logger } from "@/lib/logger";
import { getRegularStatus } from "@/lib/services/get-volunteer-progress";
import { RegularCardClient } from "./regular-card.client";

type Props = {
  userId: number;
};

export const RegularCardServer = async ({ userId }: Props) => {
  const status = await getRegularStatus(userId);

  if (!status) {
    notFound();
  }

  if (!status.regular.isRegular) {
    return (
      <VStack gap="4" maxWidth="md" marginX="auto" alignItems="stretch">
        <panda.h1 fontSize="xl" fontWeight="medium" textAlign="center">
          Not a regular volunteer yet
        </panda.h1>
        <RegularStatusCard
          regular={status.regular}
          rule={status.rule}
          perks={status.perks}
        />
        <Box display="flex" gap="3" flexWrap="wrap" justifyContent="center">
          <Link href="/" className={button()}>
            Find a shift
          </Link>
          <Link
            href="/account/progress"
            className={button({ variant: "outline" })}
          >
            My volunteering
          </Link>
        </Box>
      </VStack>
    );
  }

  after(() =>
    logCardView(userId).catch((err) =>
      logger.error({ err, userId }, "Failed to log regular card view"),
    ),
  );

  return (
    <RegularCardClient
      title={
        process.env.ORG_NAME
          ? `Regular volunteer · ${process.env.ORG_NAME}`
          : "Regular volunteer"
      }
      name={status.name}
      perks={status.perks}
      note={status.cardNote}
      validUntil={status.regular.validUntil}
    />
  );
};

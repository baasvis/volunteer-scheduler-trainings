"use client";

import { useEffect, useState } from "react";
import { Box, panda, VStack } from "styled-system/jsx";
import { RegularEmblem } from "@/components/marks/regular-emblem";
import { formatDay } from "@/lib/engagement/shifts";
import { format } from "@/utils/tz-format";

type Props = {
  title: string;
  name: string;
  perks: string[];
  note: string;
  validUntil: Date | null;
};

// The ticking clock and turning emblem make a screenshot useless at the bar
export const RegularCardClient = (props: Props) => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <VStack
      gap="4"
      padding={{ base: "6", md: "10" }}
      borderRadius="l3"
      textAlign="center"
      width="full"
      maxWidth="md"
      marginX="auto"
      boxShadow="lg"
      color="brand.offWhite"
      bg="brand.olive"
    >
      <RegularEmblem size={104} />
      <panda.p
        letterSpacing="widest"
        fontSize="sm"
        fontWeight="semibold"
        textTransform="uppercase"
        color="brand.yellow"
      >
        {props.title}
      </panda.p>
      <panda.h1
        fontSize={{ base: "3xl", md: "4xl" }}
        fontWeight="bold"
        lineHeight="1.1"
        wordBreak="break-word"
      >
        {props.name}
      </panda.h1>

      {props.perks.length > 0 && (
        <VStack gap="1">
          {props.perks.map((perk) => (
            <panda.p key={perk} fontSize="xl" fontWeight="semibold">
              {perk}
            </panda.p>
          ))}
        </VStack>
      )}

      <Box
        borderRadius="l2"
        paddingX="5"
        paddingY="2"
        borderWidth="1px"
        bg="white.a2"
        borderColor="white.a4"
      >
        <panda.p fontSize="lg">
          {now ? format(now, "EEEE d MMMM yyyy") : " "}
        </panda.p>
        <panda.p
          fontSize="4xl"
          fontWeight="bold"
          fontVariantNumeric="tabular-nums"
        >
          {now ? format(now, "HH:mm:ss") : " "}
        </panda.p>
      </Box>

      <panda.p fontSize="sm" color="brand.yellow">
        {props.validUntil
          ? `Valid until ${formatDay(props.validUntil)}`
          : "Regular volunteer"}
        {props.note && ` · ${props.note}`}
      </panda.p>
    </VStack>
  );
};

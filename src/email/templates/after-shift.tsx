import {
  Button,
  Column,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Row,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";
import { EmailFooter } from "./footer";
import { EmailHeader } from "./header";

type Props = {
  heading: string;
  paragraphs: string[];
  shiftNumber: number;
  newBadges: { image: string; label: string }[];
  becameRegular: { perks: string[] } | null;
  trainings: { image: string; title: string; when: string; url: string }[];
  progressUrl: string;
  scheduleUrl: string;
  accountUrl: string;
};

export const AfterShiftEmail = (props: Props) => (
  <Html lang="en">
    <EmailHeader />
    <Tailwind>
      <Section className="px-[32px]">
        <Row>
          <Column className="w-[100%]">
            <Heading as="h1">{props.heading}</Heading>
            {props.paragraphs.map((paragraph) => (
              <Text key={paragraph} className="whitespace-pre-line">
                {paragraph}
              </Text>
            ))}

            <Hr />

            <Heading as="h2">Your progress</Heading>
            <Text>That was shift number {props.shiftNumber}. Thank you!</Text>

            {props.newBadges.length > 0 && (
              <>
                <Text>You earned new badges:</Text>
                {props.newBadges.map((badge) => (
                  <Row key={badge.label} className="my-[6px]">
                    <Column className="w-[44px]">
                      <Img src={badge.image} width="36" height="36" alt="" />
                    </Column>
                    <Column>
                      <Text className="my-0 text-[16px] font-semibold">
                        {badge.label}
                      </Text>
                    </Column>
                  </Row>
                ))}
              </>
            )}

            {props.becameRegular && (
              <Text>
                You are now a <strong>regular volunteer</strong>.
                {props.becameRegular.perks.length > 0 &&
                  ` Your perks: ${props.becameRegular.perks.join(", ")}. Open your regular card in the app to use it.`}
              </Text>
            )}

            {props.trainings.length > 0 && (
              <>
                <Hr />
                <Heading as="h2">Ready for something new?</Heading>
                <Text>You can now join these trainings:</Text>
                {props.trainings.map((training) => (
                  <Row key={training.url} className="my-[6px]">
                    <Column className="w-[44px]">
                      <Img src={training.image} width="36" height="36" alt="" />
                    </Column>
                    <Column>
                      <Text className="my-0">
                        <Link href={training.url}>{training.title}</Link> —{" "}
                        {training.when}
                      </Text>
                    </Column>
                  </Row>
                ))}
              </>
            )}

            <Section className="my-[24px]">
              {/* Brand hex typed out: the email's Tailwind only reads whole class names. */}
              <Button
                href={props.progressUrl}
                className="rounded-[6px] bg-[#494C1A] px-[16px] py-[10px] text-[#F3F1EC]"
              >
                See all your badges
              </Button>
            </Section>

            <Text className="text-[12px] text-gray-500">
              <Link href={props.scheduleUrl}>Find your next shift</Link>. Don't
              want these emails? Switch them off under{" "}
              <Link href={props.accountUrl}>
                Account → Notification settings
              </Link>
              .
            </Text>
          </Column>
        </Row>
      </Section>
    </Tailwind>
    <EmailFooter />
  </Html>
);

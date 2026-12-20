import { Fragment } from "react";
import { Flex, panda } from "styled-system/jsx";
import { RadioButtonGroup } from "@/components/ui/radio-button-group";
import { Text } from "@/components/ui/text";
import { isFull, signupCount } from "@/lib/mappers/special-event";
import type {
  EventDetails,
  EventDetailsRole,
} from "@/lib/services/get-event-details";
import { useAuth } from "@/providers/auth";
import { NeedsLine } from "./needs-line";

type RoleItemsProps = {
  details?: EventDetails;
  roles: EventDetailsRole[];
};

export const RoleRadioItems = (props: RoleItemsProps) => {
  const { user } = useAuth();

  const userSignups = () =>
    props.details?.signups?.docs.filter((signup) => signup.user === user?.id);

  const hasUserSignedUp = () => (userSignups()?.length ?? 0) > 0;

  const roles = props.roles.map((role) => {
    const isUserSignedToThisRole = () =>
      !!userSignups()?.find((su) => su.role === role.id);
    const needsTraining = role.needs.length > 0;

    const shouldDisable = () => {
      if (isUserSignedToThisRole()) return false;
      if (isFull(role)) return true;
      if (needsTraining) return true;
      if (hasUserSignedUp()) return true;
    };

    return (
      <Fragment key={role.id}>
        <RadioButtonGroup.Item
          value={role.id.toString()}
          px="0"
          disabled={shouldDisable()}
          height="auto"
        >
          <RadioButtonGroup.ItemControl />
          <RadioButtonGroup.ItemText
            flexDirection="column"
            alignItems="stretch"
            width="full"
            px="4"
            py="3"
            fontWeight="normal"
          >
            <Flex justifyContent="space-between">
              <Text fontWeight="bolder">{role.title}</Text>
              <div>
                {isFull(role)
                  ? "Filled"
                  : `Open (${signupCount(role)}/${role.maxSignups || "∞"})`}
              </div>
            </Flex>
            {signupCount(role) > 0 ? (
              <panda.p whiteSpace="normal">
                {props.details?.signups?.docs
                  ?.filter((su) => su.role === role.id)
                  ?.map((su) => (su.totalShifts === 0 ? "🌱 " : "") + su.title)
                  .join(", ")}
              </panda.p>
            ) : (
              ""
            )}
          </RadioButtonGroup.ItemText>
          <RadioButtonGroup.ItemHiddenInput />
        </RadioButtonGroup.Item>
        {needsTraining && !isUserSignedToThisRole() && (
          <NeedsLine needs={role.needs} />
        )}
      </Fragment>
    );
  });

  return roles;
};

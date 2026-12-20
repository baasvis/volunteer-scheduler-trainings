import { type ReactNode, useState } from "react";
import { HStack, panda, VStack } from "styled-system/jsx";
import { Card } from "@/components/card";
import { RichText } from "@/components/lexical/rich-text";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { formatTimeRange, isMultiDay } from "@/lib/mappers/calendar";
import {
  isFull,
  openSpots,
  type Shift,
  shiftsOf,
  signupCount,
  takingPartSections,
} from "@/lib/mappers/special-event";
import type {
  EventDetails,
  EventDetailsRole,
} from "@/lib/services/get-event-details";
import { useAuth } from "@/providers/auth";
import { format } from "@/utils/tz-format";
import { NeedsLine } from "./needs-line";

type Props = {
  details: EventDetails;
  myRoleIds: Set<number>;
  disabled: boolean;
  onSignUp: (roleId: number) => void;
  onSignOut: (roleId: number) => void;
};

export const SpecialEventSignup = (props: Props) => {
  const { details, myRoleIds } = props;
  const [showShifts, setShowShifts] = useState(false);

  const shifts = shiftsOf(details);
  const helping = shifts.some((shift) =>
    shift.roles.some((role) => myRoleIds.has(role.id)),
  );
  const open = openSpots(shifts.flatMap((shift) => shift.roles));

  return (
    <VStack gap="8" alignItems="stretch">
      {takingPartSections(details).map((section) => (
        <section key={section.id}>
          <SectionHeading marginBottom="2">{section.title}</SectionHeading>
          {section.description && (
            <panda.div color="fg.muted" marginBottom="2">
              <RichText data={section.description} />
            </panda.div>
          )}
          <RoleList
            variant="join"
            roles={section.roles.docs}
            myRoleIds={myRoleIds}
            disabled={props.disabled}
            onSignUp={props.onSignUp}
            onSignOut={props.onSignOut}
          />
        </section>
      ))}

      {shifts.length > 0 && (
        <section>
          <SectionHeading marginBottom="2">Help out</SectionHeading>
          <panda.p color="fg.muted" marginBottom="3">
            {shifts.length} {shifts.length === 1 ? "shift" : "shifts"},{" "}
            {openSpotsText(open)}.
          </panda.p>

          {showShifts || helping ? (
            <VStack gap="3" alignItems="stretch">
              {shifts.map((shift) => (
                <ShiftCard
                  key={shift.key}
                  shift={shift}
                  dayShown={isMultiDay(details)}
                >
                  <RoleList
                    variant="shift"
                    roles={shift.roles}
                    myRoleIds={myRoleIds}
                    disabled={props.disabled}
                    onSignUp={props.onSignUp}
                    onSignOut={props.onSignOut}
                  />
                </ShiftCard>
              ))}
            </VStack>
          ) : (
            <Button variant="outline" onClick={() => setShowShifts(true)}>
              Show the shifts
            </Button>
          )}
        </section>
      )}
    </VStack>
  );
};

const openSpotsText = (open: number | null) => {
  if (open === null) return "room for everyone";
  return `${open} ${open === 1 ? "spot" : "spots"} open`;
};

type ShiftCardProps = {
  shift: Shift;
  dayShown: boolean;
  children: ReactNode;
};

const ShiftCard = ({ shift, dayShown, children }: ShiftCardProps) => (
  <Card padding="3">
    <HStack
      justifyContent="space-between"
      alignItems="baseline"
      flexWrap="wrap"
      gap="2"
    >
      <panda.h3 fontSize="lg" fontWeight="semibold">
        {shift.title}
      </panda.h3>
      <panda.span
        color="fg.muted"
        fontVariantNumeric="tabular-nums"
        whiteSpace={{ sm: "nowrap" }}
      >
        {dayShown &&
          !isMultiDay(shift) &&
          `${format(shift.start_date, "EEE")} `}
        {formatTimeRange(shift)}
      </panda.span>
    </HStack>
    {shift.description && (
      <panda.div color="fg.muted" fontSize="sm">
        <RichText data={shift.description} />
      </panda.div>
    )}
    {children}
  </Card>
);

type RoleListProps = {
  variant: "join" | "shift";
  roles: EventDetailsRole[];
  myRoleIds: Set<number>;
  disabled: boolean;
  onSignUp: (roleId: number) => void;
  onSignOut: (roleId: number) => void;
};

// One role per list: someone can help in several shifts, but not twice in one
const RoleList = ({ variant, roles, myRoleIds, ...props }: RoleListProps) => {
  const { user } = useAuth();
  const hasRole = roles.some((role) => myRoleIds.has(role.id));

  return (
    <div>
      {roles.map((role) => {
        const mine = myRoleIds.has(role.id);

        return (
          <RoleRow
            key={role.id}
            role={role}
            status={
              variant === "join"
                ? joinStatus(role, mine)
                : shiftStatus(role, mine)
            }
            mine={mine}
            canAct={Boolean(user)}
            canSignUp={canSignUp(role, mine, hasRole, props.disabled)}
            signUpLabel={variant === "join" ? "I'm coming" : "Sign up"}
            onSignUp={props.onSignUp}
            onSignOut={props.onSignOut}
            divided={variant === "shift"}
          />
        );
      })}
    </div>
  );
};

const joinStatus = (role: EventDetailsRole, mine: boolean) => {
  if (mine) return "You're coming";
  if (isFull(role)) return "Full";
  return `${signupCount(role)} coming`;
};

const shiftStatus = (role: EventDetailsRole, mine: boolean) => {
  if (mine) return "You're on this shift";
  if (isFull(role)) return "Full";
  if (role.maxSignups === 0) return `${signupCount(role)} signed up`;
  return `${signupCount(role)} of ${role.maxSignups} taken`;
};

const canSignUp = (
  role: EventDetailsRole,
  mine: boolean,
  hasRoleHere: boolean,
  disabled: boolean,
) => {
  if (disabled) return false;
  if (mine) return true;
  return !hasRoleHere && !isFull(role) && role.needs.length === 0;
};

type RoleRowProps = {
  role: EventDetailsRole;
  status: string;
  mine: boolean;
  canAct: boolean;
  canSignUp: boolean;
  signUpLabel: string;
  onSignUp: (roleId: number) => void;
  onSignOut: (roleId: number) => void;
  divided?: boolean;
};

const RoleRow = ({
  role,
  status,
  mine,
  canAct,
  canSignUp,
  signUpLabel,
  onSignUp,
  onSignOut,
  divided,
}: RoleRowProps) => (
  <HStack
    justifyContent="space-between"
    gap="3"
    paddingY="2"
    borderTopWidth={divided ? "1px" : undefined}
    borderColor="border.subtle"
    _first={{ borderTopWidth: "0" }}
  >
    <div>
      <panda.p fontWeight="semibold">{role.title}</panda.p>
      <panda.p fontSize="sm" color="fg.muted">
        {status}
      </panda.p>
      {role.needs.length > 0 && !mine && <NeedsLine needs={role.needs} />}
    </div>
    {canAct && (
      <Button
        size="sm"
        flexShrink="0"
        variant={mine ? "outline" : "solid"}
        disabled={!canSignUp}
        onClick={() => (mine ? onSignOut(role.id) : onSignUp(role.id))}
      >
        {mine ? "Cancel" : signUpLabel}
      </Button>
    )}
  </HStack>
);

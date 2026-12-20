import { Portal } from "@ark-ui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { isBefore, startOfDay } from "date-fns";
import { SquarePenIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { css } from "styled-system/css";
import { Flex, HStack, panda } from "styled-system/jsx";
import { button } from "styled-system/recipes";
import { createSignup as createSignupAction } from "@/actions/create-signup";
import { deleteSignup as deleteSignupAction } from "@/actions/delete-signup";
import { RichText } from "@/components/lexical/rich-text";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Sheet } from "@/components/ui/sheet";
import { formatEventWhen } from "@/lib/mappers/calendar";
import { isSpecialEvent } from "@/lib/mappers/special-event";
import type { EventDetails } from "@/lib/services/get-event-details";
import { useAuth } from "@/providers/auth";
import { BRAND } from "@/theme/brand";
import { RolePicker } from "./role-picker";
import { SpecialEventSignup } from "./special-event-signup";

type Props = {
  eventId?: number;
  open: boolean;
  onEventLoaded?: (eventStartDate: Date) => void;
  onClose: (eventStartDate?: Date) => void;
  onExitComplete?: () => void;
  onGoToToday?: () => void;
};

export const EventDetailsDrawer = (props: Props) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: details,
    isStale,
    isFetching,
  } = useQuery({
    queryKey: ["events", props.eventId],
    queryFn: async (): Promise<EventDetails | null> => {
      const res = await fetch(`/api/events/${props.eventId}`);
      if (res.status === 404) return null;
      return await res.json();
    },
    enabled: props.eventId !== undefined,
    refetchInterval: 1000 * 60, // refetch every minute
    refetchOnWindowFocus: "always",
  });

  const isFetchingEvents = isStale && isFetching;

  const isEventInThePast = details
    ? isBefore(details.end_date, new Date())
    : false;

  const [selectedRoleId, setSelectedRoleId] = useState<string>();

  const { mutate: deleteSignup, isPending: isDeleting } = useMutation({
    mutationFn: async (id: number) => {
      await deleteSignupAction({ id });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["events", props.eventId],
      });
      setSelectedRoleId(undefined);
    },
  });

  const { mutate: createSignup, isPending: isCreating } = useMutation({
    mutationFn: async (variables: { eventId: number; roleId: number }) => {
      await createSignupAction(variables);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["events", props.eventId],
      });
      selectCurrentRole();
      animateFireworks(Date.now() + 1500);
    },
  });

  const selectedRole = useMemo(() => {
    const roleId = Number(selectedRoleId);
    return (
      details?.roles?.docs.find(({ id }) => id === roleId) ??
      details?.sections.docs
        .flatMap((s) => s.roles?.docs ?? [])
        .find(({ id }) => id === roleId)
    );
  }, [selectedRoleId, details]);

  const userSignups = useMemo(
    () =>
      details?.signups?.docs.filter(
        ({ user: signupUser }) => signupUser === user?.id,
      ),
    [details, user],
  );

  const hasUserSignedUp = useMemo(
    () => (userSignups?.length ?? 0) > 0,
    [userSignups],
  );

  const myRoleIds = useMemo(
    () =>
      new Set(
        userSignups?.flatMap(({ role }) => (role === null ? [] : [role])),
      ),
    [userSignups],
  );

  const isEventNotFound = details === null;
  const newEventLoading = !isEventNotFound && details?.id !== props.eventId;
  const isSpecial = details ? isSpecialEvent(details) : false;

  const selectCurrentRole = useCallback(() => {
    setSelectedRoleId(
      details?.signups?.docs
        .filter((signup) => signup.user === user?.id)
        .map((signup) => signup.role?.toString())
        .shift() ?? undefined,
    );
  }, [details, user]);

  useEffect(() => {
    // Reset selected role on exit
    if (!props.eventId) {
      setSelectedRoleId(undefined);
    }

    if (props.open && details?.start_date) {
      props.onEventLoaded?.(startOfDay(new Date(details.start_date)));
    }

    // On loading a new event, select the role the user has signed up for
    const shouldSelectRole = !selectedRoleId && !newEventLoading;
    if (shouldSelectRole) {
      selectCurrentRole();
    }
  }, [
    props.eventId,
    props.onEventLoaded,
    props.open,
    details?.start_date,
    selectedRoleId,
    newEventLoading,
    selectCurrentRole,
  ]);

  const onSigningButtonClicked = () => {
    const id = details?.id;
    if (!id) throw new Error("Unexpected, missing event id");

    const _selectedRoleId = selectedRoleId;
    const _selectedRole = _selectedRoleId
      ? Number.parseInt(_selectedRoleId, 10)
      : undefined;
    if (!_selectedRole) throw new Error("Unexpected, missing role id");

    if (hasUserSignedUp) {
      const signup = userSignups?.find((su) => su.role === _selectedRole);
      if (!signup) return;

      deleteSignup(signup.id);
      return;
    }

    createSignup({ eventId: id, roleId: _selectedRole });
  };

  return (
    <Sheet.Root
      open={props.open}
      onOpenChange={({ open }) => {
        !open &&
          props.onClose(details ? new Date(details.start_date) : undefined);
      }}
      onExitComplete={props.onExitComplete}
      variant={{
        base: "bottom",
        md: "right",
      }}
      unmountOnExit
    >
      <Portal>
        <Sheet.Backdrop />
        <Sheet.Positioner>
          <Sheet.Content
            maxHeight={{ base: "80vh", md: "100vh" }}
            overflowY="auto"
            // avoid flash of old content on open, delay open animation
            style={{
              display: newEventLoading ? "none" : undefined,
            }}
          >
            {isEventNotFound ? (
              <EventNotFound onGoToToday={props.onGoToToday} />
            ) : (
              <Suspense>
                <Sheet.Header>
                  <Flex gap="2" alignItems={"flex-end"}>
                    <Sheet.Title fontSize="2xl">{details?.title}</Sheet.Title>
                    {user?.roles?.includes("admin") && (
                      <Link
                        href={`/admin/collections/events/${details?.id}`}
                        target={"_blank"}
                        className={css({
                          textDecoration: "underline",
                          fontSize: "xl",
                        })}
                      >
                        <HStack gap={1}>
                          edit
                          <SquarePenIcon size={16} />
                        </HStack>
                      </Link>
                    )}
                  </Flex>
                  <Sheet.Description>
                    <Badge>{details && formatEventWhen(details)}</Badge>
                  </Sheet.Description>
                  <Sheet.Description>
                    {((details?.tags &&
                      Array.isArray(details.tags) &&
                      details.tags.length > 0) ||
                      (details?.locations &&
                        Array.isArray(details.locations) &&
                        details.locations.length > 0)) && (
                      <HStack gap="2" marginY="2" flexWrap="wrap">
                        {details?.tags?.map((tag) =>
                          typeof tag === "object" && tag !== null ? (
                            <Badge key={tag.id}>{tag.text}</Badge>
                          ) : null,
                        )}
                        {details?.locations?.map((location) =>
                          typeof location === "object" && location !== null ? (
                            <Badge key={location.id}>{location.title}</Badge>
                          ) : null,
                        )}
                      </HStack>
                    )}
                  </Sheet.Description>
                  <Sheet.Description>
                    {details?.description && (
                      <RichText data={details.description} />
                    )}
                  </Sheet.Description>
                  <Sheet.CloseTrigger
                    position="absolute"
                    top={{
                      base: "3",
                      md: "4",
                    }}
                    right={{ base: "2", md: "4" }}
                    asChild
                  >
                    <IconButton variant="ghost" size="lg">
                      <XIcon />
                    </IconButton>
                  </Sheet.CloseTrigger>
                </Sheet.Header>
                <Sheet.Body justifyContent="end">
                  {details && isSpecial ? (
                    <SpecialEventSignup
                      details={details}
                      myRoleIds={myRoleIds}
                      disabled={
                        isEventInThePast ||
                        isCreating ||
                        isDeleting ||
                        isFetchingEvents
                      }
                      onSignUp={(roleId) =>
                        createSignup({ eventId: details.id, roleId })
                      }
                      onSignOut={(roleId) => {
                        const signup = userSignups?.find(
                          (userSignup) => userSignup.role === roleId,
                        );
                        if (signup) deleteSignup(signup.id);
                      }}
                    />
                  ) : (
                    <RolePicker
                      details={details}
                      selectedRoleId={selectedRoleId}
                      onSelect={setSelectedRoleId}
                    />
                  )}
                  {user &&
                    (isEventInThePast ? (
                      <Alert.Root
                        marginBottom="-4"
                        marginTop="8"
                        borderColor="border.default"
                      >
                        <Alert.Indicator />
                        <Alert.Content>
                          <Alert.Title>This event is in the past</Alert.Title>
                          <Alert.Description>
                            You cannot alter your signup for this event, as it
                            has already happened.
                          </Alert.Description>
                        </Alert.Content>
                      </Alert.Root>
                    ) : (
                      <Alert.Root
                        marginBottom="-4"
                        marginTop="8"
                        borderColor="border.default"
                      >
                        <Alert.Indicator />
                        <Alert.Content>
                          <Alert.Title>
                            We are counting on your help
                          </Alert.Title>
                          <Alert.Description>
                            Only apply for roles you are sure you can attend. If
                            you are no longer able to attend, please remove your
                            signup.
                          </Alert.Description>
                        </Alert.Content>
                      </Alert.Root>
                    ))}
                </Sheet.Body>
                <Sheet.Footer justifyContent="center">
                  {!user && (
                    <HStack>
                      Want to help out?{" "}
                      <Link href="/auth/sign-in" className={button()}>
                        Sign in
                      </Link>{" "}
                      or{" "}
                      <Link href="/auth/register" className={button()}>
                        Register
                      </Link>
                    </HStack>
                  )}
                  {user && !isSpecial && (
                    <Button
                      width="full"
                      variant="solid"
                      colorPalette={hasUserSignedUp ? "tomato" : "olive"}
                      disabled={
                        isEventInThePast ||
                        (!hasUserSignedUp && !selectedRoleId)
                      }
                      loading={
                        details === undefined ||
                        isCreating ||
                        isDeleting ||
                        isFetchingEvents
                      }
                      onClick={() => onSigningButtonClicked()}
                    >
                      {selectedRoleId ? (
                        <>
                          {hasUserSignedUp ? "Sign out of" : "Sign up for"}
                          <panda.span fontWeight="black">
                            {selectedRole?.title}
                          </panda.span>
                          role
                        </>
                      ) : (
                        "Select a role"
                      )}
                    </Button>
                  )}
                </Sheet.Footer>
              </Suspense>
            )}
          </Sheet.Content>
        </Sheet.Positioner>
      </Portal>
    </Sheet.Root>
  );
};

const EventNotFound = (props: { onGoToToday?: () => void }) => (
  <>
    <Sheet.Header>
      <Sheet.Title fontSize="2xl">Event not found</Sheet.Title>
      <Sheet.Description>
        This event doesn't exist or has been removed.
      </Sheet.Description>
      <Sheet.CloseTrigger
        position="absolute"
        top={{
          base: "3",
          md: "4",
        }}
        right={{ base: "2", md: "4" }}
        asChild
      >
        <IconButton variant="ghost" size="lg">
          <XIcon />
        </IconButton>
      </Sheet.CloseTrigger>
    </Sheet.Header>
    {props.onGoToToday && (
      <Sheet.Footer justifyContent="center">
        <Button width="full" variant="solid" onClick={props.onGoToToday}>
          Go to today's shifts
        </Button>
      </Sheet.Footer>
    )}
  </>
);

const colors = [BRAND.red, BRAND.yellow, BRAND.olive, BRAND.offWhite];
const animateFireworks = (end: number) => {
  confetti({
    particleCount: 4,
    angle: 60,
    spread: 55,
    origin: { x: 0 },
    colors: colors,
    zIndex: 5000,
  });
  confetti({
    particleCount: 4,
    angle: 120,
    spread: 55,
    origin: { x: 1 },
    colors: colors,
    zIndex: 5000,
  });

  if (Date.now() < end) {
    setTimeout(() => animateFireworks(end), 100);
  }
};
